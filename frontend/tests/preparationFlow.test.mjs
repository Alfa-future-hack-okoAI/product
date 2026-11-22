import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
const source = readFileSync(new URL('../src/services/preparationFlow.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } }).outputText
const { createPreparationCoordinator } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
function fixture(overrides = {}, state = new Map()) {
 let time = 0, starts = [], statuses = 0, syncs = 0
 const storage = { getItem: key => state.get(key) ?? null, setItem: (k, v) => state.set(k, v), removeItem: k => state.delete(k) }
 const api = {
  available: async () => true,
  hasAnalysis: async () => false,
  start: async (company, key) => { starts.push([company, key]); return { request_id: 'request', status: 'pending' } },
  status: async () => { statuses++; return { request_id: 'request', status: 'ready' } },
  sync: async () => ({ state: ++syncs === 1 ? 'waiting' : 'synced' }),
  ...overrides,
 }
 const coordinator = createPreparationCoordinator({ api, storage, uuid: () => 'stable-key', now: () => time, sleep: async () => { time += 1000 }, timeoutMs: 5000 })
 return { coordinator, state, starts, get statuses() { return statuses }, get syncs() { return syncs } }
}
test('waits for Account ready AND BI synced and shares the same running job', async () => {
 const f = fixture(), progress = []
 const one = f.coordinator('user', 'company', { onProgress: t => progress.push(t) })
 const two = f.coordinator('user', 'company')
 assert.equal(one, two)
 await Promise.all([one, two])
 assert.deepEqual(f.starts, [['company', 'stable-key']])
 assert.equal(f.statuses, 1)
 assert.equal(f.syncs, 2)
 assert.equal(f.state.size, 0)
 assert.ok(progress.some(t => t.includes('Загружаем')))
})
test('reload resumes saved request without posting or accepting an older analysis', async () => {
 const state = new Map([['analysis-preparation:user:company', JSON.stringify({ key: 'old-key', requestId: 'request' })]])
 const f = fixture({ hasAnalysis: async () => true }, state)
 await f.coordinator('user', 'company')
 assert.equal(f.starts.length, 0)
 assert.equal(f.syncs, 2)
 assert.equal(state.size, 0)
})
test('lost POST response reuses persisted idempotency key on retry', async () => {
 const state = new Map(), keys = []
 let attempts = 0
 const f = fixture({ start: async (_company, key) => { keys.push(key); if (++attempts === 1) throw new Error('network timeout'); return { request_id: 'request', status: 'ready' } } }, state)
 await assert.rejects(f.coordinator('user', 'company'), /network timeout/)
 await f.coordinator('user', 'company')
 assert.deepEqual(keys, ['stable-key', 'stable-key'])
})
test('existing analysis is reused; explicit regeneration creates a new request', async () => {
 const f = fixture({ hasAnalysis: async () => true })
 await f.coordinator('user', 'company')
 assert.equal(f.starts.length, 0)
 await f.coordinator('user', 'company', { force: true })
 assert.equal(f.starts.length, 1)
})
test('Checko is refused before any job is created', async () => {
 const f = fixture({ available: async () => false })
 await assert.rejects(f.coordinator('user', 'company'), /ИНН/)
 assert.equal(f.starts.length, 0)
})
test('failed generation and blocked import are shown instead of empty or mock analytics', async () => {
 const failed = fixture({ status: async () => ({ request_id: 'request', status: 'failed', error: { message: 'LLM недоступна' } }) })
 await assert.rejects(failed.coordinator('user', 'company'), /LLM недоступна/)
 assert.equal(failed.state.size, 0)
 const blocked = fixture({ sync: async () => ({ state: 'blocked' }) })
 await assert.rejects(blocked.coordinator('user', 'company'), /хранилище/)
 assert.equal(blocked.state.size, 1)
})
test('timeout retains request so a later refresh can resume it', async () => {
 const f = fixture({ status: async () => ({ request_id: 'request', status: 'pending' }) })
 await assert.rejects(f.coordinator('user', 'company'), /ещё готовится/)
 assert.equal(f.state.size, 1)
 assert.equal(f.starts.length, 1)
})
test('request storage is isolated between users', async () => {
 const f = fixture()
 await Promise.all([f.coordinator('alice', 'company'), f.coordinator('bob', 'company')])
 assert.equal(f.starts.length, 2)
})

test('manual report sends the selected period and returns the synced request', async () => {
 const starts = []
 const f = fixture({
  hasAnalysis: async () => true,
  start: async (_company, _key, period) => {
   starts.push(period)
   return { request_id: `report-${period}`, status: 'ready' }
  },
 })
 const requests = await Promise.all([
  f.coordinator('user', 'company', { period: '24h' }),
  f.coordinator('user', 'company', { period: '7d' }),
 ])
 assert.deepEqual(starts.sort(), ['24h', '7d'])
 assert.deepEqual(requests, ['report-24h', 'report-7d'])
})

test('a presentation read does not create an automatic preparation', async () => {
 const f = fixture()
 assert.equal(await f.coordinator('user', 'company', { resumeOnly: true }), undefined)
 assert.equal(f.starts.length, 0)
})

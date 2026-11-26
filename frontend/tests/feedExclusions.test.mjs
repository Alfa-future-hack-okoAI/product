import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/services/feedExclusions.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const feed = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

const now = Date.parse('2026-11-25T12:00:00.000Z')
const item = (id, ageMs = 60 * 60 * 1000, overrides = {}) => ({
	id,
	title: `News ${id}`,
	url: `https://example.test/${id}`,
	source: 'Source',
	publishedAt: '25.11.2026 11:00',
	publishedAtIso: new Date(now - ageMs).toISOString(),
	status: 'risk',
	...overrides,
})
const snapshot = (itemValue, overrides = {}) => ({
	item: itemValue,
	excluded: true,
	position: 1,
	period: '24h',
	savedAt: now,
	...overrides,
})

test('snapshot keys require an authenticated user and isolate both user and company', () => {
	assert.equal(feed.feedExclusionStorageKey(null, 'company-a'), null)
	assert.notEqual(feed.feedExclusionStorageKey('alice', 'company-a'), feed.feedExclusionStorageKey('bob', 'company-a'))
	assert.notEqual(feed.feedExclusionStorageKey('alice', 'company-a'), feed.feedExclusionStorageKey('alice', 'company-b'))
})

test('an excluded news item omitted by the API returns to its original position in-period', () => {
	const hidden = item('hidden')
	const merged = feed.mergeFeedWithExclusionSnapshots(
		[item('first'), item('third')],
		[snapshot(hidden)],
		'24h',
		now,
	)
	assert.deepEqual(merged.items.map(row => row.id), ['first', 'hidden', 'third'])
	assert.equal(merged.items[1].excluded, true)
	assert.equal(merged.snapshots.length, 1)
})

test('a row restored elsewhere uses the server state instead of the old local snapshot', () => {
	const old = item('hidden', undefined, { pinned: true })
	const fresh = item('hidden', 30 * 60 * 1000, { title: 'Updated title', pinned: false })
	const merged = feed.mergeFeedWithExclusionSnapshots([fresh], [snapshot(old)], '24h', now)
	assert.equal(merged.items.length, 1)
	assert.equal(merged.items[0].title, 'Updated title')
	assert.equal(merged.items[0].pinned, false)
	assert.equal(merged.items[0].excluded, undefined)
	assert.equal(merged.snapshots.length, 0)
})

test('a confirmed restore remains visible when omitted, then clears its snapshot when returned', () => {
	const restored = snapshot(item('restored'), { excluded: false })
	const omitted = feed.mergeFeedWithExclusionSnapshots([item('first')], [restored], '24h', now)
	assert.deepEqual(omitted.items.map(row => row.id), ['first', 'restored'])
	assert.equal(omitted.items[1].excluded, false)
	assert.equal(omitted.snapshots.length, 1)

	const returned = feed.mergeFeedWithExclusionSnapshots([item('restored')], [restored], '24h', now)
	assert.equal(returned.items[0].excluded, undefined)
	assert.equal(returned.snapshots.length, 0)
})

test('period eligibility uses raw publication time and prunes entries past seven days', () => {
	const twoDaysOld = snapshot(item('two-days', 2 * 24 * 60 * 60 * 1000))
	const eightDaysOld = snapshot(item('eight-days', 8 * 24 * 60 * 60 * 1000))
	const shortPeriod = feed.mergeFeedWithExclusionSnapshots([], [twoDaysOld, eightDaysOld], '24h', now)
	assert.deepEqual(shortPeriod.items, [])
	assert.equal(shortPeriod.snapshots.length, 1)
	const threeDays = feed.mergeFeedWithExclusionSnapshots([], shortPeriod.snapshots, '3d', now)
	assert.deepEqual(threeDays.items.map(row => row.id), ['two-days'])
})

test('equal saved positions are inserted deterministically by news id', () => {
	const merged = feed.mergeFeedWithExclusionSnapshots([], [
		snapshot(item('z-news')),
		snapshot(item('a-news')),
	], '24h', now)
	assert.deepEqual(merged.items.map(row => row.id), ['a-news', 'z-news'])
})

test('unsaved snapshots override stale storage and survive storage errors', () => {
	const key = feed.feedExclusionStorageKey('storage-user', 'storage-company')
	const stored = new Map()
	const storage = {
		getItem: storageKey => stored.get(storageKey) ?? null,
		setItem: (storageKey, value) => stored.set(storageKey, value),
	}
	const saved = snapshot(item('persisted'))
	feed.writeFeedExclusionSnapshots(storage, key, [saved])
	assert.equal(feed.readFeedExclusionSnapshots(storage, key).length, 1)
	stored.delete(key)
	assert.deepEqual(feed.readFeedExclusionSnapshots(storage, key), [])
	feed.writeFeedExclusionSnapshots(storage, key, [saved])
	const failedWriteStorage = {
		getItem: storage.getItem,
		setItem: () => { throw new Error('storage disabled') },
	}
	feed.writeFeedExclusionSnapshots(failedWriteStorage, key, [])
	assert.deepEqual(feed.readFeedExclusionSnapshots(storage, key), [])

	const memoryKey = feed.feedExclusionStorageKey('memory-user', 'memory-company')
	const unavailable = { getItem: () => { throw new Error('storage disabled') }, setItem: () => { throw new Error('storage disabled') } }
	feed.writeFeedExclusionSnapshots(unavailable, memoryKey, [saved])
	assert.equal(feed.readFeedExclusionSnapshots(unavailable, memoryKey)[0].item.id, 'persisted')
})

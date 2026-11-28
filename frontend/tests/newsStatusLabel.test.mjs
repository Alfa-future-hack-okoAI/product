import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/lib/newsStatusLabel.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const { newsStatusLabel } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

test('uses the server label without requiring a level in the feed display', () => {
	assert.equal(newsStatusLabel('high_risk', 'Риск'), 'Риск')
	assert.equal(newsStatusLabel('high_risk', 'Высокий риск'), 'Высокий риск')
	assert.equal(newsStatusLabel('opportunity', ' Возможность '), 'Возможность')
})

test('uses the existing card level for missing or outdated risk labels', () => {
	assert.equal(newsStatusLabel('high_risk', 'высокий риск', 'medium'), 'Риск')
	assert.equal(newsStatusLabel('high_risk', undefined, 'low'), 'Риск')
	assert.equal(newsStatusLabel('high_risk', ' ', 'high'), 'Высокий риск')
	assert.equal(newsStatusLabel('not_analyzed', null), undefined)
})

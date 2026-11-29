import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/constants/alfaIntegration.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const { ALFA_DEMO_USERS, ALFA_SPLIT_DEV_USER, findAlfaAccessUser } = await import(
	'data:text/javascript;base64,' + Buffer.from(code).toString('base64'),
)

test('split DEV Alfa access recognizes the new CEO without changing the demo selector users', () => {
	assert.equal(ALFA_DEMO_USERS.some(user => user.id === ALFA_SPLIT_DEV_USER.id), false)
	assert.equal(findAlfaAccessUser(ALFA_SPLIT_DEV_USER.id, false), undefined)
	assert.deepEqual(findAlfaAccessUser(ALFA_SPLIT_DEV_USER.id, true), ALFA_SPLIT_DEV_USER)
	assert.equal(ALFA_SPLIT_DEV_USER.role, 'Генеральный директор')
	assert.equal(findAlfaAccessUser('UNKNOWN_USER', true), undefined)

	for (const user of ALFA_DEMO_USERS) {
		assert.deepEqual(findAlfaAccessUser(user.id, false), user)
	}
})

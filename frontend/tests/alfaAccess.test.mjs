import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/constants/alfaIntegration.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const {
	ALFA_DEMO_USERS,
	ALFA_SPLIT_DEV_CFO_USER,
	ALFA_SPLIT_DEV_USER,
	ALFA_SPLIT_DEV_USERS,
	findAlfaAccessUser,
} = await import(
	'data:text/javascript;base64,' + Buffer.from(code).toString('base64'),
)

test('split DEV Alfa access recognizes the dedicated CEO and CFO without changing demo selector users', () => {
	assert.equal(ALFA_SPLIT_DEV_CFO_USER.id, 'F_DEV_SEVERIN_CFO')
	assert.equal(ALFA_SPLIT_DEV_CFO_USER.role, 'Финансовый директор')
	assert.deepEqual(ALFA_SPLIT_DEV_USERS, [ALFA_SPLIT_DEV_USER, ALFA_SPLIT_DEV_CFO_USER])
	for (const user of ALFA_SPLIT_DEV_USERS) {
		assert.equal(ALFA_DEMO_USERS.some(account => account.id === user.id), false)
		assert.equal(findAlfaAccessUser(user.id, false), undefined)
		assert.deepEqual(findAlfaAccessUser(user.id, true), user)
	}
	assert.equal(ALFA_SPLIT_DEV_USER.role, 'Генеральный директор')
	assert.equal(findAlfaAccessUser('UNKNOWN_USER', true), undefined)

	for (const user of ALFA_DEMO_USERS) {
		assert.deepEqual(findAlfaAccessUser(user.id, false), user)
	}
})

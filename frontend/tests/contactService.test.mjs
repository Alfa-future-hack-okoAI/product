import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const calls = []
const storage = new Map()
const VERIFIED_USER_ID = '00000000-0000-4000-8000-000000000700'
let currentUserId = VERIFIED_USER_ID
let switchUserAfterMe = null
let serverContacts = []
let importHandler = async () => ({ data: undefined, status: 204 })
let addHandler = async (_path, body) => ({ data: body, status: 201 })

globalThis.localStorage = {
	getItem: key => storage.get(key) ?? null,
	setItem: (key, value) => storage.set(key, String(value)),
	removeItem: key => storage.delete(key),
}
globalThis.__contactsUtils = {
	isEmail: address => address.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim()),
	isPhone: address => {
		const value = address.trim()
		const digits = value.replace(/\D/g, '').length
		return value.length <= 40 && /^\+?[\d\s().-]+$/.test(value) && digits >= 5 && digits <= 15
	},
}
globalThis.__contactsApiClient = {
	async get(path, config) {
		calls.push({ method: 'GET', path, config })
		if (path === '/users/me') {
			const id = currentUserId
			if (switchUserAfterMe) {
				currentUserId = switchUserAfterMe
				switchUserAfterMe = null
			}
			return { data: { id } }
		}
		if (path === '/users/me/contacts') {
			if (config?.headers?.['X-Contacts-User'] !== currentUserId) throw new Error('owner mismatch')
			return { data: serverContacts }
		}
		throw new Error(`Unexpected GET ${path}`)
	},
	async post(path, body, config) {
		calls.push({ method: 'POST', path, body, config })
		if (config?.headers?.['X-Contacts-User'] !== currentUserId) throw new Error('owner mismatch')
		if (path === '/users/me/contacts/import') return importHandler(path, body)
		if (path === '/users/me/contacts') return addHandler(path, body)
		throw new Error(`Unexpected POST ${path}`)
	},
	async delete(path, config) {
		calls.push({ method: 'DELETE', path, config })
		if (config?.headers?.['X-Contacts-User'] !== currentUserId) throw new Error('owner mismatch')
		return { data: undefined, status: 204 }
	},
}

const source = readFileSync(new URL('../src/services/contactService.ts', import.meta.url), 'utf8')
	.replace("import { apiClient } from './apiClient'", 'const apiClient = globalThis.__contactsApiClient')
	.replace(
		"import { isEmail, isPhone, type Contact } from './contacts'",
		"const { isEmail, isPhone } = globalThis.__contactsUtils; type Contact = { id: string; name: string; address: string }",
	)
const code = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const service = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)

const uuid = index => `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`
const contact = (index, extra = {}) => ({ id: uuid(index), name: `Person ${index}`, address: `person${index}@firm.test`, ...extra })

const reset = () => {
	calls.length = 0
	storage.clear()
	currentUserId = VERIFIED_USER_ID
	switchUserAfterMe = null
	serverContacts = [contact(999)]
	importHandler = async () => ({ data: undefined, status: 204 })
	addHandler = async (_path, body) => ({ data: body, status: 201 })
}

test('loads contacts for verified user and imports only that user legacy data', async () => {
	reset()
	const valid = contact(1)
	const malformed = { id: 'not-a-uuid', name: 'Broken', address: 'broken@firm.test' }
	const invalidFields = contact(2, { address: 'bad address' })
	const raw = JSON.stringify([valid, malformed, invalidFields])
	storage.set('user_id', 'stale-user')
	storage.set(`responsible_contacts:${VERIFIED_USER_ID}`, raw)
	storage.set('responsible_contacts:stale-user', JSON.stringify([contact(3)]))
	storage.set('responsible_contacts:anonymous', JSON.stringify([contact(4)]))

	const result = await service.loadContactsForCurrentUser()
	assert.equal(result.userId, VERIFIED_USER_ID)
	assert.deepEqual(result.contacts, [contact(999)])
	const importCall = calls.find(call => call.method === 'POST' && call.path === '/users/me/contacts/import')
	assert.deepEqual(importCall.body, { contacts: [valid] })
	assert.equal(importCall.config.headers['X-Contacts-User'], VERIFIED_USER_ID)
	assert.equal(storage.has(`responsible_contacts:${VERIFIED_USER_ID}`), true)
	assert.deepEqual(JSON.parse(storage.get(`responsible_contacts:${VERIFIED_USER_ID}`)), [malformed, invalidFields])
	assert.equal(storage.get('responsible_contacts:stale-user'), JSON.stringify([contact(3)]))
	assert.equal(storage.get('responsible_contacts:anonymous'), JSON.stringify([contact(4)]))
	assert.ok(calls.some(call => call.method === 'GET' && call.path === '/users/me'))
	assert.ok(calls.some(call => call.method === 'GET' && call.path === '/users/me/contacts'))
})

test('does not import malformed-only or anonymous legacy contacts', async () => {
	reset()
	const malformedOnly = JSON.stringify([{ id: 'bad-id', name: 'Broken', address: 'x@y.test' }])
	storage.set(`responsible_contacts:${VERIFIED_USER_ID}`, malformedOnly)
	storage.set('responsible_contacts:anonymous', JSON.stringify([contact(4)]))

	const result = await service.loadContactsForCurrentUser()
	assert.deepEqual(result.contacts, [contact(999)])
	assert.equal(calls.some(call => call.path === '/users/me/contacts/import'), false)
	assert.equal(storage.get(`responsible_contacts:${VERIFIED_USER_ID}`), malformedOnly)
	assert.equal(storage.has('responsible_contacts:anonymous'), true)
})

test('imports in batches of at most 100 and retains the legacy key until every batch is acknowledged', async () => {
	reset()
	const raw = JSON.stringify(Array.from({ length: 101 }, (_, index) => contact(index + 10)))
	storage.set(`responsible_contacts:${VERIFIED_USER_ID}`, raw)
	let importCount = 0
	importHandler = async () => {
		importCount += 1
		if (importCount === 2) throw new Error('temporary failure')
		return { data: undefined, status: 204 }
	}
	await assert.rejects(service.loadContactsForCurrentUser(), /temporary failure/)
	assert.equal(storage.get(`responsible_contacts:${VERIFIED_USER_ID}`), raw)
	assert.deepEqual(calls.filter(call => call.path === '/users/me/contacts/import').map(call => call.body.contacts.length), [100, 1])

	calls.length = 0
	importCount = 0
	importHandler = async (_path, body) => {
		importCount += 1
		return { data: undefined, status: 204 }
	}
	await service.loadContactsForCurrentUser()
	assert.deepEqual(calls.filter(call => call.path === '/users/me/contacts/import').map(call => call.body.contacts.length), [100, 1])
	assert.equal(storage.has(`responsible_contacts:${VERIFIED_USER_ID}`), false)
})

test('uses Account contact endpoints with the verified owner precondition', async () => {
	reset()
	const saved = await service.addContact(contact(5), VERIFIED_USER_ID)
	assert.deepEqual(saved, contact(5))
	const addCall = calls.find(call => call.method === 'POST' && call.path === '/users/me/contacts')
	assert.equal(addCall.body.id, uuid(5))
	assert.equal(addCall.config.headers['X-Contacts-User'], VERIFIED_USER_ID)
	await service.deleteContact(uuid(5), VERIFIED_USER_ID)
	const deleteCall = calls.find(call => call.method === 'DELETE' && call.path === `/users/me/contacts/${uuid(5)}`)
	assert.equal(deleteCall.config.headers['X-Contacts-User'], VERIFIED_USER_ID)

	currentUserId = '00000000-0000-4000-8000-000000000702'
	await assert.rejects(service.addContact(contact(6), VERIFIED_USER_ID), /owner mismatch/)
	assert.equal(calls.find(call => call.method === 'POST' && call.body?.id === uuid(6)).config.headers['X-Contacts-User'], VERIFIED_USER_ID)
})

test('server owner precondition rejects a stale account on contacts reads', async () => {
	reset()
	switchUserAfterMe = '00000000-0000-4000-8000-000000000701'
	await assert.rejects(service.loadContactsForCurrentUser(), /owner mismatch/)
})

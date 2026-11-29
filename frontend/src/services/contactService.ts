import { apiClient } from './apiClient'
import { isEmail, isPhone, type Contact } from './contacts'

const LEGACY_CONTACTS_PREFIX = 'responsible_contacts:'
const IMPORT_BATCH_SIZE = 100
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface ContactsForUser {
	userId: string
	contacts: Contact[]
}

const isContact = (value: unknown): value is Contact => {
	if (!value || typeof value !== 'object') return false
	const contact = value as Partial<Contact>
	return typeof contact.id === 'string' && UUID_PATTERN.test(contact.id) &&
		typeof contact.name === 'string' && contact.name.trim().length > 0 &&
		typeof contact.address === 'string' && contact.address.trim().length > 0
}

const hasValidFields = (contact: Contact) => {
	const name = contact.name.trim()
	const address = contact.address.trim()
	return name.length > 0 && name.length <= 120 && address.length > 0 && address.length <= 254 &&
		(isEmail(address) || isPhone(address))
}

const getVerifiedUserId = async (signal?: AbortSignal): Promise<string> => {
	const { data } = await apiClient.get<{ id?: unknown }>('/users/me', { signal })
	if (typeof data.id !== 'string' || !data.id.trim()) {
		throw new Error('Не удалось определить текущий аккаунт.')
	}
	return data.id.trim()
}

const ownerConfig = (userId: string, signal?: AbortSignal) => ({
	signal,
	headers: { 'X-Contacts-User': userId },
})

interface ParsedLegacyContacts {
	valid: Contact[]
	invalid: unknown[]
}

const parseLegacyContacts = (raw: string): ParsedLegacyContacts | null => {
	try {
		const parsed: unknown = JSON.parse(raw)
		if (!Array.isArray(parsed)) return null

		const valid: Contact[] = []
		const invalid: unknown[] = []
		const ids = new Set<string>()
		for (const value of parsed) {
			if (!isContact(value) || !hasValidFields(value) || ids.has(value.id.toLowerCase())) {
				invalid.push(value)
				continue
			}
			ids.add(value.id.toLowerCase())
			valid.push({ id: value.id, name: value.name.trim(), address: value.address.trim() })
		}
		return { valid, invalid }
	} catch {
		return null
	}
}

const migrateLegacyContacts = async (userId: string, signal?: AbortSignal) => {
	const key = `${LEGACY_CONTACTS_PREFIX}${userId}`
	const raw = localStorage.getItem(key)
	if (raw === null) return

	const parsed = parseLegacyContacts(raw)
	if (!parsed || parsed.valid.length === 0) return

	for (let offset = 0; offset < parsed.valid.length; offset += IMPORT_BATCH_SIZE) {
		const contacts = parsed.valid.slice(offset, offset + IMPORT_BATCH_SIZE)
		await apiClient.post('/users/me/contacts/import', { contacts }, ownerConfig(userId, signal))
	}

	// Remove only the data that was acknowledged, and only if another tab or action
	// has not replaced the legacy value while the request was in flight.
	if (localStorage.getItem(key) !== raw) return
	if (parsed.invalid.length === 0) localStorage.removeItem(key)
	else localStorage.setItem(key, JSON.stringify(parsed.invalid))
}

const normalizeServerContacts = (data: unknown): Contact[] => {
	if (!Array.isArray(data)) throw new Error('Сервер вернул некорректный список контактов.')
	return data.filter(isContact).map(contact => ({
		id: contact.id,
		name: contact.name.trim(),
		address: contact.address.trim(),
	}))
}

export const loadContactsForCurrentUser = async (signal?: AbortSignal): Promise<ContactsForUser> => {
	const userId = await getVerifiedUserId(signal)
	await migrateLegacyContacts(userId, signal)
	const { data } = await apiClient.get<unknown>('/users/me/contacts', ownerConfig(userId, signal))
	return { userId, contacts: normalizeServerContacts(data) }
}

export const addContact = async (
	contact: Contact,
	expectedUserId: string,
	signal?: AbortSignal,
): Promise<Contact> => {
	const payload = { id: contact.id, name: contact.name.trim(), address: contact.address.trim() }
	const { data } = await apiClient.post<unknown>('/users/me/contacts', payload, ownerConfig(expectedUserId, signal))
	if (!isContact(data)) throw new Error('Сервер вернул некорректный контакт.')
	return { id: data.id, name: data.name.trim(), address: data.address.trim() }
}

export const deleteContact = async (id: string, expectedUserId: string, signal?: AbortSignal): Promise<void> => {
	await apiClient.delete(`/users/me/contacts/${encodeURIComponent(id)}`, ownerConfig(expectedUserId, signal))
}

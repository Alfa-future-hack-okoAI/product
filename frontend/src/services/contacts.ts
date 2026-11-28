// Ответственные лица, которым предприниматель пересылает карточку. Хранятся в браузере пользователя:
// серверного хранилища контактов и отправки писем или SMS в стеке пока нет (см. ml/docs/ENTRY_FLOW.md, задача 6).

export interface Contact {
	id: string
	name: string
	address: string // почта или телефон
}

const key = () => `responsible_contacts:${localStorage.getItem('user_id') || 'anonymous'}`

export const isEmail = (address: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim())
export const isPhone = (address: string) => /^\+?[\d\s()-]{7,20}$/.test(address.trim())

export function loadContacts(): Contact[] {
	try {
		const raw = JSON.parse(localStorage.getItem(key()) || '[]')
		return Array.isArray(raw)
			? raw.filter((c): c is Contact => typeof c?.id === 'string' && typeof c?.name === 'string' && typeof c?.address === 'string')
			: []
	} catch {
		return []
	}
}

export function saveContacts(contacts: Contact[]) {
	localStorage.setItem(key(), JSON.stringify(contacts))
}

export interface ForwardContent {
	title: string
	summary?: string
	action?: string
	url: string
}

// Текст пересылки: получатель, скорее всего, без доступа к приложению, поэтому суть — в самом тексте, ссылка — дополнительно
export function forwardText({ title, summary, action, url }: ForwardContent): string {
	return [title, summary, action && `Что сделать: ${action}`, url].filter(Boolean).join('\n\n')
}

// Ссылка, которая открывает письмо или SMS с готовым текстом в приложении устройства
export function forwardHref(contact: Contact, content: ForwardContent): string {
	const body = encodeURIComponent(forwardText(content))
	if (isEmail(contact.address)) {
		return `mailto:${encodeURIComponent(contact.address.trim())}?subject=${encodeURIComponent(content.title)}&body=${body}`
	}
	return `sms:${contact.address.replace(/[^\d+]/g, '')}?body=${body}`
}

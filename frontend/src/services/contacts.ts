export interface Contact {
	id: string
	name: string
	address: string // почта или телефон
}

export const isEmail = (address: string) => address.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.trim())
export const isPhone = (address: string) => {
	const value = address.trim()
	const digitCount = value.replace(/\D/g, '').length
	return value.length <= 40 && /^\+?[\d\s().-]+$/.test(value) && digitCount >= 5 && digitCount <= 15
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

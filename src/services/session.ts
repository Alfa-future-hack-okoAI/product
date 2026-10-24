// Сессия пользователя: токены Account-Service, профиль и выбранная компания.
// Хранится в localStorage, чтобы обновление страницы не выкидывало на /login.

export interface SessionCompany {
	id: string // UUID компании в Account-Service — для его URL
	externalId: string // U_* из датасета — этим id компанию знает ML-сервис
	name: string
	role: string // должность пользователя в этой компании: «финансовый директор» и т. п.
}

export interface SessionUser {
	id: string
	externalId: string // F_* из датасета
	fullName: string
	phone: string
	role: string
	city?: string
}

export interface Session {
	accessToken: string
	refreshToken: string
	user: SessionUser
	companies: SessionCompany[]
	activeCompanyId: string
}

const KEY = 'oko.session'

export const loadSession = (): Session | null => {
	try {
		const raw = localStorage.getItem(KEY)
		return raw ? (JSON.parse(raw) as Session) : null
	} catch {
		return null
	}
}

export const saveSession = (s: Session) => {
	try {
		localStorage.setItem(KEY, JSON.stringify(s))
	} catch {
		// приватный режим браузера: сессия проживёт до перезагрузки страницы
	}
}

export const clearSession = () => {
	try {
		localStorage.removeItem(KEY)
	} catch {
		// нечего чистить
	}
}

export const activeCompany = (s: Session | null = loadSession()) =>
	s?.companies.find(c => c.id === s.activeCompanyId) ?? s?.companies[0] ?? null

// С чем идём в ML-сервис: U_* активной компании, должность пользователя в ней
// (от неё пороги и порядок блоков) и UUID пользователя — под ним ML хранит
// его профиль показа: скрытые и отмеченные новости, веса тем.
export interface MlContext {
	companyId: string
	role?: string
	userId?: string
}

export const mlContext = (
	s: Session | null = loadSession(),
): MlContext | null => {
	const c = activeCompany(s)
	return s && c
		? { companyId: c.externalId, role: c.role, userId: s.user.id }
		: null
}

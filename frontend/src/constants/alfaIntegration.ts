export const ALFA_ENTRY_PATH = '/alfa/connect'
export const ALFA_LOGIN_PATH = '/login?from=alfa'
export const ALFA_DASHBOARD_PATH = '/alfa/index.html'
export const ALFA_DASHBOARD_LOGIN_PATH = '/login?from=alfa-dashboard'
export const ALFA_DEMO_SESSION_PATH = '/__alfa-demo/session'

export const ALFA_DEFAULT_USER = 'F_12800'
export const ALFA_COMPANY_ID = '9737fe64-4675-599b-b1b7-e22717bc2279'

export const ALFA_DEMO_USERS = [
	{ id: 'F_93095', role: 'Собственник бизнеса' },
	{ id: 'F_11036', role: 'Генеральный директор' },
	{ id: 'F_7823', role: 'Финансовый директор' },
	{ id: 'F_64980', role: 'Главный бухгалтер' },
	{ id: 'F_12800', role: 'Руководитель казначейства' },
	{ id: 'F_45687', role: 'Другие руководители' },
] as const

export const ALFA_SPLIT_DEV_USER = { id: 'F_DEV_SEVERIN_CEO', role: 'Генеральный директор' } as const

export const findAlfaAccessUser = (externalId: string, isSplitDevFrontend: boolean) =>
	ALFA_DEMO_USERS.find(account => account.id === externalId) ??
	(isSplitDevFrontend && externalId === ALFA_SPLIT_DEV_USER.id ? ALFA_SPLIT_DEV_USER : undefined)

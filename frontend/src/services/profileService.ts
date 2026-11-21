import { ACCOUNT_API, apiClient } from './apiClient'
import { prepareUpdatedCompany, requestAiPreparation } from './preparationService'
import { loadSession, saveSession } from './session'
import type {
	BusinessProfile,
	ProfileCompanyResponse,
	UserRole,
} from '@/types/profile'

export type { BusinessProfile }

export const MOCK_PROFILE_DATA: ProfileCompanyResponse = {
	user: {
		id: 'SYNTH_F_001928',
		fullName: 'Миллер Сергей Борисович',
		phone: '+79630771567',
		birthDate: '19.01.2005',
		role: 'CFO',
		roleTitle: 'Финансовый директор',
		city: 'г. Москва',
	},
	activeCompany: {
		id: 'SYNTH_U_100234',
		name: 'ООО «Уралснаб»',
		inn: '7736050003',
		registrationDate: 'рег. 2 августа 2002 (24 г.)',
		city: 'Нижний Новгород',
		region: 'Нижегородская обл.',
		orgType: 'ООО',
		ownershipType: 'Частная собственность',
		companyGroup: 'группа компаний “ММЦ”', // Поставь null, чтобы проверить скрытие плашки
	},
	availableCompanies: [
		{
			id: 'SYNTH_U_100234',
			name: 'ООО «Уралснаб»',
			inn: '7736050003',
		},
		{
			id: 'SYNTH_U_889211',
			name: 'ООО “Урал-Логистик Групп”',
			inn: '7456012890',
		},
		{
			id: 'SYNTH_U_445120',
			name: 'АО “Магнитогорский Снаб”',
			inn: '7456099123',
		},
	],
	metrics: {
		okvedNames: [
			'оптовая торговля',
			'оптовая торговля топливом',
			'оптовая торговля топливом и сырьем',
		],
		businessModel: 'B2B',
		businessModelDescription: 'бизнес - потребителю',
		headcount: '<100 ч',
		headcountCategory: 'средний',
		geography: 'региональный',
		ftsCountryName: 'Китай',
		geographyDescription: 'охват одного города/региона',
		seasonality: 'спрос круглый год',
		salesChannel: 'тендеры/госзакупки',

		revenue: 120000000,
		netProfit: -120000000,
		operatingExpenses: 36000000,
		costOfSales: 72000000,
		netProfitMargin: 50,
		ltv: 72000000,
		operatingCashFlow: 36000000,
		currentLiquidityRatio: 1.6,
		payrollShare: 40,
		cac: 10000,
		goal: 'удержание позиций и оптимизация расходов',
	},
	vulnerabilities: [
		'1–2 крупных клиента дают >50% выручки',
		'высокая доля кредитов/лизинга',
	],
}

const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === '1'

// Карточка компании из Account-Service: GET /api/account-service/companies/{id}.
// Поля — как в его README (CompanyForUser); здесь только то, что нужно экрану.
interface AccountCompany {
	id: string
	external_id: string
	name: string
	role: string
	profile: {
		org_type: string | null
		okfs_name: string | null
		company_age_years_gradation: string | null
		mainokved_name: string | null
		amount_workers_fns_gradation: string | null
		amount_workers_spark_gradation: string | null
		fts_country_name: string | null
		revenue_company: string | null
		group_id: string | null
		city: string | null
		region: string | null
		global_sector: string | null
	}
	business_profile: BusinessProfile
}

// Должность из Account-Service → код роли экрана (front-api.md).
const ROLE_CODES: Record<string, UserRole> = {
	'собственник бизнеса': 'OWNER',
	'генеральный директор': 'CEO',
	'финансовый директор': 'CFO',
	'главный бухгалтер': 'CHIEF_ACCOUNTANT',
	'руководитель казначейства': 'TREASURER',
	'другие руководители': 'TOP_MANAGER',
}

// Расшифровки кодов бизнес-профиля — из README Account-Service (BusinessProfile).
const SALES_MODEL: Record<string, string> = {
	B2B: 'бизнесу',
	B2C: 'физическим лицам',
	B2G: 'государственным заказчикам',
}
const SALES_CHANNEL: Record<string, string> = { marketplace: 'маркетплейс' }
const SEASONALITY: Record<string, string> = {
	Steady_Year: 'спрос круглый год',
	'Summer/Spring_Peak': 'пик весной и летом',
	'Winter/Autumn_Peak': 'пик осенью и зимой',
}
const GOALS: Record<string, string> = {
	Aggressive_Growth_Scaling: 'активный рост и масштабирование',
	Maintaining_Market_Position_Cost_Optimization:
		'удержание позиций и оптимизация затрат',
	Achieving_Profitability_Resolving_Cash_Flow_Issues:
		'выход на прибыльность и решение проблем с денежным потоком',
}
const VULNERABILITIES: Record<string, string> = {
	Import_Exchange_Rate: 'зависимость от импорта и курса валют',
	High_Reliance_Loans_Leasing: 'высокая зависимость от кредитов и лизинга',
}
const TAX_REGIMES: Record<string, string> = {
	OSNO: 'общая система (ОСНО)',
	USN: 'упрощённая (УСН)',
	ESXH: 'сельхозналог (ЕСХН)',
	PSN: 'патентная (ПСН)',
	NPD: 'налог на профессиональный доход',
	AUSN: 'автоматизированная УСН',
}

// Поля формы бизнес-профиля: допустимые значения — ровно enum Account-Service
export const BUSINESS_PROFILE_FIELDS: {
	key: keyof BusinessProfile
	title: string
	options: Record<string, string>
}[] = [
	{ key: 'sales_model', title: 'Кому продаёт компания', options: SALES_MODEL },
	{
		key: 'primary_sales_channel',
		title: 'Основной канал продаж',
		options: SALES_CHANNEL,
	},
	{ key: 'tax_regime', title: 'Налоговый режим', options: TAX_REGIMES },
	{ key: 'seasonality', title: 'Сезонность спроса', options: SEASONALITY },
	{ key: 'ceo_goal', title: 'Цель компании на год', options: GOALS },
	{
		key: 'key_vulnerability',
		title: 'Главная уязвимость',
		options: VULNERABILITIES,
	},
]

const ORG_TYPES: Record<string, string> = {
	КОММ_ОРГ: 'коммерческая организация',
}

const NO_DATA = 'нет данных'

const decode = (
	codes: Record<string, string>,
	v: string | null,
	fallback: string,
) => (v && codes[v]) || v || fallback

// GET /api/profile/company/{companyId} из front-api.md собирается на фронтенде
// из двух ответов Account-Service: /users/me (сохранён в сессии при входе)
// и /companies/{id}. companyId — UUID компании в Account-Service.
export const fetchCompanyProfile = async (
	companyId: string,
): Promise<ProfileCompanyResponse> => {
	if (USE_MOCKS) return MOCK_PROFILE_DATA
	const session = loadSession()
	if (!session) throw new Error('Нет сессии')
	const { data: c } = await apiClient.get<AccountCompany>(
		`${ACCOUNT_API}/companies/${companyId}`,
	)
	const p = c.profile
	const b = c.business_profile
	return {
		user: {
			id: session.user.externalId,
			fullName: session.user.fullName,
			phone: session.user.phone,
			role: ROLE_CODES[c.role] ?? 'TOP_MANAGER',
			roleTitle: c.role,
			city: session.user.city,
		},
		activeCompany: {
			id: c.id,
			name: c.name,
			// ИНН в обезличенных данных нет: показываем идентификатор из датасета
			inn: c.external_id,
			registrationDate: p.company_age_years_gradation
				? `возраст ${p.company_age_years_gradation} лет`
				: NO_DATA,
			city: p.city ?? NO_DATA,
			region: p.region ?? NO_DATA,
			orgType: decode(ORG_TYPES, p.org_type, NO_DATA),
			ownershipType: p.okfs_name?.toLowerCase() ?? NO_DATA,
			companyGroup: p.group_id ? 'входит в группу компаний' : null,
		},
		availableCompanies: session.companies.map(x => ({
			id: x.id,
			name: x.name,
			inn: x.externalId,
		})),
		metrics: {
			okvedNames: [p.mainokved_name, p.global_sector].filter((x): x is string =>
				Boolean(x),
			),
			businessModel: b.sales_model ?? '—',
			businessModelDescription: decode(
				SALES_MODEL,
				b.sales_model,
				'не указана',
			),
			headcount:
				p.amount_workers_fns_gradation ??
				p.amount_workers_spark_gradation ??
				'—',
			headcountCategory: 'сотрудников',
			geography: p.region ?? '—',
			ftsCountryName: p.fts_country_name,
			geographyDescription: p.city ?? '',
			seasonality: decode(SEASONALITY, b.seasonality, 'не указана'),
			salesChannel: decode(SALES_CHANNEL, b.primary_sales_channel, 'не указан'),
			revenue: p.revenue_company === null ? null : Number(p.revenue_company),
			// Этих показателей в данных организаторов нет
			netProfit: null,
			operatingExpenses: null,
			costOfSales: null,
			netProfitMargin: null,
			ltv: null,
			operatingCashFlow: null,
			currentLiquidityRatio: null,
			payrollShare: null,
			cac: null,
			goal: decode(GOALS, b.ceo_goal, 'не указана'),
		},
		businessProfile: b,
		vulnerabilities: b.key_vulnerability
			? [decode(VULNERABILITIES, b.key_vulnerability, '')]
			: [],
	}
}

// Смена активной компании: запоминается в сессии браузера (отдельной ручки
// в Account-Service нет — компания передаётся в каждом запросе), и ML получает
// заявку на подготовку карточек под эту компанию.
// Сохранить бизнес-профиль: PATCH /companies/{id}. Account сам рассылает
// CompanyUpdated; заявка на подготовку нужна, чтобы ML пересобрал карточки
// под новые данные (смысловой ключ подготовки включает контекст компании).
export const updateBusinessProfile = async (
	companyId: string,
	value: BusinessProfile,
) => {
	await apiClient.patch(`${ACCOUNT_API}/companies/${companyId}`, value)
	void prepareUpdatedCompany(companyId).catch(() => undefined)
}

export const switchActiveCompany = async (companyId: string) => {
	const session = loadSession()
	if (session) saveSession({ ...session, activeCompanyId: companyId })
	void requestAiPreparation(companyId).catch(() => undefined)
	return { activeCompanyId: companyId }
}

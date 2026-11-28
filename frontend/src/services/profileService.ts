import { apiClient } from './apiClient'
import { ensureCompanyAnalysis } from './preparationService'
import type {
	AuthLoginResponse,
	UserMeResponse,
	BackendCompanyDetailResponse,
	ProfileCompanyResponse,
	UserProfile,
	AvailableCompanyItem,
	CompanyMetrics,
	CompanyFormData,
	BusinessProfile,
} from '@/types/profile'
import {
	SALES_CHANNEL_TO_LABEL,
	LABEL_TO_SALES_CHANNEL,
	SEASONALITY_TO_LABEL,
	LABEL_TO_SEASONALITY,
	TAX_REGIME_TO_LABEL,
	LABEL_TO_TAX_REGIME,
	VULNERABILITY_TO_LABEL,
	LABEL_TO_VULNERABILITY,
	CEO_GOAL_TO_LABEL,
	LABEL_TO_CEO_GOAL,
	orDash,
} from '@/constants/companyEnums'

const ACTIVE_COMPANY_KEY = 'active_company_id'
const ACTIVE_COMPANY_IS_INN_KEY = 'active_company_is_inn'

export const BUSINESS_PROFILE_FIELDS: { key: keyof BusinessProfile; title: string; options: Record<string, string> }[] = [
	{ key: 'sales_model', title: 'Кому продаёт компания', options: { B2B: 'Компании', B2C: 'Люди', B2G: 'Государство' } },
	{ key: 'primary_sales_channel', title: 'Основной канал продаж', options: SALES_CHANNEL_TO_LABEL },
	{ key: 'tax_regime', title: 'Налоговый режим', options: TAX_REGIME_TO_LABEL },
	{ key: 'seasonality', title: 'Сезонность спроса', options: SEASONALITY_TO_LABEL },
	{ key: 'ceo_goal', title: 'Цель компании на год', options: CEO_GOAL_TO_LABEL },
	{ key: 'key_vulnerability', title: 'Главная уязвимость', options: VULNERABILITY_TO_LABEL },
]

export const getSavedActiveCompanyId = (): string | null =>
	localStorage.getItem(ACTIVE_COMPANY_KEY)

export const isSavedCompanyAddedByInn = (): boolean =>
	localStorage.getItem(ACTIVE_COMPANY_IS_INN_KEY) === 'true'

export const saveActiveCompanyState = (
	companyId: string,
	hasInn: boolean,
): void => {
	localStorage.setItem(ACTIVE_COMPANY_KEY, companyId)
	localStorage.setItem(ACTIVE_COMPANY_IS_INN_KEY, String(hasInn))
}

const toNullableNumber = (val?: string | number | null): number | null => {
	if (val === undefined || val === null || val === '') return null
	const n = typeof val === 'number' ? val : Number(val)
	return isNaN(n) ? null : n
}

export const saveAuthSession = (data: AuthLoginResponse): void => {
	localStorage.setItem('access_token', data.access_token)
	localStorage.removeItem(ACTIVE_COMPANY_KEY)
	localStorage.removeItem(ACTIVE_COMPANY_IS_INN_KEY)
	localStorage.removeItem('user_id')
	localStorage.removeItem('user_role')
	localStorage.removeItem('refresh_token')
	if (data.refresh_token) {
		localStorage.setItem('refresh_token', data.refresh_token)
	}
}

export const loginUser = async (
	phone_number: string,
	password: string,
): Promise<AuthLoginResponse> => {
	const { data } = await apiClient.post<AuthLoginResponse>('/auth/login', {
		phone_number,
		password,
	})
	saveAuthSession(data)
	return data
}

export const logoutUser = (): void => {
	localStorage.removeItem('access_token')
	localStorage.removeItem('refresh_token')
	localStorage.removeItem(ACTIVE_COMPANY_KEY)
	localStorage.removeItem(ACTIVE_COMPANY_IS_INN_KEY)
	localStorage.removeItem('user_id')
	localStorage.removeItem('user_role')
}
export const fetchCurrentUser = async (signal?: AbortSignal): Promise<UserProfile> => {
	const { data } = await apiClient.get<UserMeResponse>('/users/me', { signal })
	const fullName = [data.first_name, data.last_name]
		.filter(Boolean)
		.join(' ')
		.trim()

	// Сохраняем для быстрых запросов аналитики и регенерации
	if (data.id) localStorage.setItem('user_id', data.id)
	if (data.role) localStorage.setItem('user_role', data.role)

	return {
		id: data.id,
		externalId: data.external_id,
		name: orDash(fullName),
		phone: orDash(data.phone_number),
		role: orDash(data.role),
		city: orDash(data.locations?.[0]?.city),
	}
}

export const fetchUserCompanies = async (signal?: AbortSignal): Promise<AvailableCompanyItem[]> => {
	type CompanyItem = Pick<BackendCompanyDetailResponse, 'id' | 'name' | 'inn' | 'source' | 'profile_status'>
	const list: CompanyItem[] = []
	for (let page = 1; ; page++) {
		const { data } = await apiClient.get<CompanyItem[] | { items: CompanyItem[]; total: number }>(
			'/companies', { params: { page, page_size: 100 }, signal },
		)
		const items = Array.isArray(data) ? data : data.items || []
		list.push(...items)
		if (Array.isArray(data) || items.length === 0 || list.length >= data.total || items.length < 100) break
	}

	return list.map(item => {
		const rawInn = item.inn ? String(item.inn).trim() : null
		const isSynthetic = !rawInn || item.source === 'fixture'
		return {
			id: String(item.id),
			name: orDash(item.name),
			inn: rawInn,
			isSynthetic,
			profileAvailable: item.profile_status === 'available',
		}
	})
}

export const fetchCompanyDetail = async (
	companyId: string,
	signal?: AbortSignal,
): Promise<BackendCompanyDetailResponse> => {
	const { data } = await apiClient.get<BackendCompanyDetailResponse>(
		`/companies/${companyId}`,
		{ signal },
	)
	return data
}

/**
 * Сборка полного профиля с жестким запоминанием выбранной компании
 */

const formatRegistrationDate = (raw?: string | null): string => {
	if (!raw) return '---'
	const match = String(raw)
		.trim()
		.match(/^(\d{4})-(\d{2})-(\d{2})/)
	if (match) {
		return `${match[3]}.${match[2]}.${match[1]}`
	}
	return String(raw).trim() || '---'
}


export const fetchCompanyProfile = async (
	targetCompanyId?: string,
): Promise<ProfileCompanyResponse> => {
	const desiredId = targetCompanyId || getSavedActiveCompanyId()
	const desiredDetail = desiredId ? fetchCompanyDetail(desiredId).catch(() => undefined) : undefined
	const [user, availableCompanies] = await Promise.all([
		fetchCurrentUser(),
		fetchUserCompanies(),
	])

	if (availableCompanies.length === 0) {
		return {
			user,
			activeCompany: {
				id: '',
				name: '---',
				inn: null,
				isSynthetic: true,
				aiAvailable: false,
				registrationDate: '---',
				city: '---',
				region: '---',
			},
			availableCompanies: [],
			metrics: createEmptyMetrics(true),
			vulnerabilities: ['---'],
		}
	}

	const selectedItem =
		availableCompanies.find(c => c.id === desiredId) ||
		availableCompanies.find(c => c.isSynthetic && c.profileAvailable) ||
		availableCompanies.find(c => c.isSynthetic) || availableCompanies[0]

	const prefetched = selectedItem.id === desiredId ? await desiredDetail : undefined
	const detail = prefetched ?? await fetchCompanyDetail(selectedItem.id)

	const rawInn = detail.inn ? String(detail.inn).trim() : selectedItem.inn
	const isSynthetic = !rawInn || detail.source === 'fixture'
	const aiAvailable = detail.ai_preparation_available ?? isSynthetic

	// Запоминаем активную компанию в localStorage
	saveActiveCompanyState(detail.id, !isSynthetic)

	const prof = detail.profile || {}
	const biz = detail.business_profile || {}
	const info = detail.infoCompany || {}
	const fin = detail.financials || {}
	const payments = detail.payments || {}
	const ml = detail.ml_context || {}

	// 1. Собираем Сектор экономики:
	// Берем mainokved_name (выделяется красным) + до 2 уникальных из economicSectorCompany
	const mainOkved =
		prof.mainokved_name?.trim() ||
		info.primaryEconomicSectorCompany?.name?.trim() ||
		null

	const additionalSectors: string[] = []

	if (Array.isArray(info.economicSectorCompany)) {
		for (const item of info.economicSectorCompany) {
			const sectorName = item?.name?.trim()
			if (
				sectorName &&
				sectorName.toLowerCase() !== mainOkved?.toLowerCase() &&
				!additionalSectors.some(
					existing => existing.toLowerCase() === sectorName.toLowerCase(),
				)
			) {
				additionalSectors.push(sectorName)
			}
			if (additionalSectors.length >= 2) break
		}
	}

	// Для синтетических компаний (где нет economicSectorCompany) добавляем global_sector вторым тегом
	if (
		additionalSectors.length === 0 &&
		prof.global_sector &&
		prof.global_sector.trim().toLowerCase() !== mainOkved?.toLowerCase()
	) {
		additionalSectors.push(prof.global_sector.trim())
	}

	const okvedNames = [...(mainOkved ? [mainOkved] : []), ...additionalSectors]
	if (okvedNames.length === 0) {
		okvedNames.push('---')
	}

	// 2. Численность (employee_count для ИНН, иначе градация ФНС/СПАРК)
	const rawHeadcount =
		info.employee_count ??
		prof.amount_workers_fns_gradation ??
		prof.amount_workers_spark_gradation

	// 3. Перевод Enum-полей business_profile
	const salesChannelLabel = biz.primary_sales_channel
		? SALES_CHANNEL_TO_LABEL[biz.primary_sales_channel] ||
			biz.primary_sales_channel
		: '---'

	const seasonalityLabel = biz.seasonality
		? SEASONALITY_TO_LABEL[biz.seasonality] || biz.seasonality
		: '---'

	const taxSystemLabel = biz.tax_regime
		? TAX_REGIME_TO_LABEL[biz.tax_regime] || biz.tax_regime
		: '---'

	const goalLabel = biz.ceo_goal
		? CEO_GOAL_TO_LABEL[biz.ceo_goal] || biz.ceo_goal
		: '---'

	// 4. Уязвимости
	const rawVuln = biz.key_vulnerability
	let vulnerabilities: string[] = []
	if (Array.isArray(rawVuln) && rawVuln.length > 0) {
		vulnerabilities = rawVuln.map(v => VULNERABILITY_TO_LABEL[v] || v)
	} else if (typeof rawVuln === 'string' && rawVuln.trim()) {
		vulnerabilities = rawVuln
			.split(',')
			.map(v => v.trim())
			.filter(Boolean)
			.map(v => VULNERABILITY_TO_LABEL[v] || v)
	}
	if (vulnerabilities.length === 0) {
		vulnerabilities = ['---']
	}

	const rawTop1Share = toNullableNumber(ml.buyers?.top1_share)
	const top1BuyerShare =
		rawTop1Share !== null ? `${Math.round(rawTop1Share * 100)}%` : '---'

	const metrics: CompanyMetrics = {
		isSynthetic,
		mainOkvedName: mainOkved,
		okvedNames,
		businessModel: orDash(biz.sales_model),
		headcount:
			rawHeadcount !== undefined && rawHeadcount !== null && rawHeadcount !== ''
				? rawHeadcount
				: '---',
		seasonality: seasonalityLabel,
		salesChannel: salesChannelLabel,
		taxRegimeCode: orDash(biz.tax_regime),
		taxSystem: taxSystemLabel,
		goal: goalLabel,

		// Базовые финансы (учитываем поля из financials Чекко)
		revenue: toNullableNumber(
			fin.revenue ?? prof.revenue_company ?? ml.revenue,
		),
		netProfit: toNullableNumber(fin.net_profit),
		operatingExpenses: toNullableNumber(
			fin.operating_expenses ?? fin.administrative_expenses,
		),
		costOfSales: toNullableNumber(fin.cost_of_sales),

		// Доп. метрики для компаний с ИНН (из financials Чекко)
		netProfitMargin: toNullableNumber(fin.net_profit_margin),
		ltv: toNullableNumber(fin.ltv),
		operatingCashFlow: toNullableNumber(fin.operating_cash_flow),
		currentLiquidityRatio:
			fin.current_ratio ?? fin.current_liquidity_ratio ?? null,
		payrollShare: toNullableNumber(
			fin.payroll_payment_share ?? fin.payroll_share,
		),
		cac: toNullableNumber(fin.cac),

		// Доп. метрики для синтетических компаний
		syntheticExtra: {
			okfsName: orDash(prof.okfs_name),
			ecoMarkLabel: orDash(prof.eco_mark_label),
			groupRevenue: toNullableNumber(ml.group_revenue),
			groupSize:
				ml.group_size !== undefined && ml.group_size !== null
					? `${ml.group_size} комп.`
					: '---',
			incomingPaymentsAmount: toNullableNumber(payments.incoming_amount),
			incomingPaymentsCount:
				payments.incoming_count !== undefined &&
				payments.incoming_count !== null
					? `${payments.incoming_count} опер.`
					: '---',
			outgoingPaymentsAmount: toNullableNumber(payments.outgoing_amount),
			counterpartiesTotal:
				detail.counterparties_total !== undefined &&
				detail.counterparties_total !== null
					? String(detail.counterparties_total)
					: '---',
			top1BuyerShare,
			vedStatus:
				prof.fts_flag === true
					? 'Есть ВЭД'
					: prof.fts_flag === false
						? 'Без ВЭД'
						: '---',
		},
	}

	// Возраст компании для синтетики ИЛИ дата регистрации registered_at для ИНН
	const ageOrRegDate = isSynthetic
		? prof.company_age_years_gradation
			? `${prof.company_age_years_gradation} лет`
			: '---'
		: formatRegistrationDate(info.registered_at ?? info.registration_date)

	return {
		user: {
			...user,
			role: orDash(detail.role || user.role),
		},
		activeCompany: {
			id: detail.id,
			name: orDash(detail.name),
			inn: rawInn,
			isSynthetic,
			aiAvailable,
			companyGroup: prof.group_id ? `Группа: ${prof.group_id}` : null,
			registrationDate: ageOrRegDate,
			city: orDash(prof.city ?? info.city),
			region: orDash(prof.region ?? info.region),
		},
		availableCompanies,
		businessProfile: {
			sales_model: biz.sales_model ?? null,
			primary_sales_channel: biz.primary_sales_channel ?? null,
			tax_regime: biz.tax_regime ?? null,
			seasonality: biz.seasonality ?? null,
			ceo_goal: biz.ceo_goal ?? null,
			key_vulnerability: Array.isArray(biz.key_vulnerability) ? biz.key_vulnerability[0] ?? null : biz.key_vulnerability ?? null,
		},
		metrics,
		vulnerabilities,
	}
}

export async function updateBusinessProfile(companyId: string, value: BusinessProfile, aiAvailable: boolean) {
	await apiClient.patch(`/companies/${companyId}`, value)
	if (aiAvailable) void ensureCompanyAnalysis(companyId, { force: true }).catch(() => undefined)
}

/**
 * Переключение активной компании
 */
export const switchActiveCompany = async (companyId: string): Promise<void> => {
	localStorage.setItem(ACTIVE_COMPANY_KEY, companyId)
}

/**
 * Добавление новой компании по ИНН: POST /companies
 */
export const createCompanyByInn = async (
	formData: CompanyFormData,
): Promise<string> => {
	const mappedVulnerability = formData.vulnerabilities
		.map(v =>
			v === 'Свой вариант'
				? formData.customVulnerability?.trim()
				: LABEL_TO_VULNERABILITY[v] || v,
		)
		.filter(Boolean)[0]

	const role = localStorage.getItem('user_role') || (await fetchCurrentUser()).role

	const payload = {
		inn: formData.inn.trim(),
		role,
		business_profile: {
			sales_model: formData.businessModel || 'B2B',
			primary_sales_channel:
				LABEL_TO_SALES_CHANNEL[formData.salesChannel] || 'direct_sales',
			tax_regime: LABEL_TO_TAX_REGIME[formData.taxSystem] || 'OSNO',
			seasonality: LABEL_TO_SEASONALITY[formData.seasonality] || 'Steady_Year',
			key_vulnerability: mappedVulnerability || null,
			ceo_goal:
				formData.goal === 'Не указывать'
					? null
					: LABEL_TO_CEO_GOAL[formData.goal] || null,
		},
	}

	const { data } = await apiClient.post<{ id: string }>('/companies', payload)
	const newCompanyId = data?.id

	if (newCompanyId) {
		saveActiveCompanyState(newCompanyId, true)
	}

	return newCompanyId
}

const createEmptyMetrics = (isSynthetic: boolean): CompanyMetrics => ({
	isSynthetic,
	mainOkvedName: null,
	okvedNames: ['---'],
	businessModel: '---',
	headcount: '---',
	seasonality: '---',
	salesChannel: '---',
	taxRegimeCode: '---',
	taxSystem: '---',
	goal: '---',
	revenue: null,
	netProfit: null,
	operatingExpenses: null,
	costOfSales: null,
	netProfitMargin: null,
	ltv: null,
	operatingCashFlow: null,
	currentLiquidityRatio: null,
	payrollShare: null,
	cac: null,
	syntheticExtra: {
		okfsName: '---',
		ecoMarkLabel: '---',
		groupRevenue: null,
		groupSize: '---',
		incomingPaymentsAmount: null,
		incomingPaymentsCount: '---',
		outgoingPaymentsAmount: null,
		counterpartiesTotal: '---',
		top1BuyerShare: '---',
		vedStatus: '---',
	},
})

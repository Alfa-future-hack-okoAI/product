export interface AuthLoginResponse {
	access_token: string
	refresh_token: string
	token_type: string
}

export interface UserMeResponse {
	id: string
	external_id: string
	phone_number: string
	first_name: string
	last_name: string
	role: string
	locations?: Array<{
		city: string
		region: string
	}>
}

export interface EconomicSectorItemDto {
	classOkved?: number | string | null
	name?: string | null
	globalSector?: string | null
}

// Ответ GET /companies/{company_id}
export interface BackendCompanyDetailResponse {
	id: string
	external_id?: string | null
	name: string
	profile_status?: string
	source?: 'fixture' | 'checko' | string | null
	inn?: string | null
	role?: string | null
	ai_preparation_available?: boolean
	profile?: {
		org_type?: string | null
		okfs_name?: string | null
		company_age_years_gradation?: string | null
		eco_mark_label?: string | null
		mainokved_code?: string | null
		mainokved_name?: string | null
		amount_workers_fns_gradation?: string | null
		amount_workers_spark_gradation?: string | null
		fts_flag?: boolean | null
		factoring_mark?: boolean | null
		revenue_company?: string | number | null
		group_id?: string | null
		city?: string | null
		region?: string | null
		global_sector?: string | null
	} | null
	business_profile?: {
		sales_model?: string | null
		primary_sales_channel?: string | null
		tax_regime?: string | null
		key_vulnerability?: string | string[] | null
		seasonality?: string | null
		ceo_goal?: string | null
	} | null
	infoCompany?: {
		ogrn?: string | null
		name?: string | null
		full_name?: string | null
		registered_at?: string | null
		registration_date?: string | null
		city?: string | null
		region?: string | null
		employee_count?: number | string | null
		economicSectorCompany?: EconomicSectorItemDto[] | null
		primaryEconomicSectorCompany?: EconomicSectorItemDto | null
	} | null
	financials?: {
		year?: number | null
		revenue?: number | string | null
		net_profit?: number | string | null
		cost_of_sales?: number | string | null
		gross_profit?: number | string | null
		gross_profit_margin?: number | string | null
		commercial_expenses?: number | string | null
		administrative_expenses?: number | string | null
		operating_expenses?: number | string | null
		net_profit_margin?: number | string | null
		operating_cash_flow?: number | string | null
		current_ratio?: number | string | null
		current_liquidity_ratio?: number | string | null
		payroll_payments?: number | string | null
		payroll_payment_share?: number | string | null
		payroll_share?: number | string | null
		revenue_per_employee?: number | string | null
		sales_expense_ratio?: number | string | null
		cac?: number | string | null
		ltv?: number | string | null
	} | null
	payments?: {
		incoming_amount?: string | number | null
		incoming_count?: number | null
		outgoing_amount?: string | number | null
		outgoing_count?: number | null
		self_amount?: string | number | null
		self_count?: number | null
	} | null
	counterparties_total?: number | null
	ml_context?: {
		revenue?: string | number | null
		group_revenue?: string | number | null
		group_size?: number | null
		buyers?: {
			total_amount?: string | number | null
			count?: number | null
			top1_share?: string | number | null
		} | null
		suppliers?: {
			total_amount?: string | number | null
			count?: number | null
			top1_share?: string | number | null
		} | null
	} | null
}

// ==================== UI-МОДЕЛИ ====================
export interface UserProfile {
	id: string
	externalId: string
	name: string
	phone: string
	role: string
	city: string
}

export interface ActiveCompanyDetails {
	id: string
	name: string
	inn: string | null // null если синтетическая компания (fixture)
	isSynthetic: boolean // true если без ИНН (из синт. данных)
	aiAvailable: boolean // false для компаний добавленных по ИНН
	companyGroup?: string | null
	registrationDate: string // для ИНН — дата, для синтетики — возраст компании
	city: string
	region: string
}

export interface AvailableCompanyItem {
	id: string
	name: string
	inn: string | null
	isSynthetic: boolean
	profileAvailable?: boolean
}

export interface SyntheticExtraMetrics {
	okfsName: string // Форма собственности ("ЧАСТНАЯ СОБСТВЕННОСТЬ")
	ecoMarkLabel: string // Динамика / эко-маркировка ("Оптимизация")
	groupRevenue: number | null // Выручка группы компаний (46012494.00)
	groupSize: string // Размер группы ("3 компании")
	incomingPaymentsAmount: number | null // Входящие платежи сумма (32000.00)
	incomingPaymentsCount: string // Входящие платежи кол-во ("8 операций")
	outgoingPaymentsAmount: number | null // Исходящие платежи сумма
	counterpartiesTotal: string // Контрагенты ("1 контрагент")
	top1BuyerShare: string // Доля крупнейшего покупателя ("100%")
	vedStatus: string // ВЭД ("Да" / "Нет")
}

export interface CompanyMetrics {
	isSynthetic: boolean
	mainOkvedName: string | null // Основной ОКВЭД (выделяется красноватым цветом)
	okvedNames: string[] // Все отображаемые сектора (1 основной + до 2 доп.)
	businessModel: string
	headcount: string | number
	seasonality: string
	salesChannel: string
	taxRegimeCode: string // Короткий код ('OSNO', 'USN'...) или '---' для карточки "Налоги"
	taxSystem: string // Полное название налогового режима
	goal: string

	// Базовые финансовые метрики
	revenue: number | null
	netProfit: number | null
	operatingExpenses: number | null
	costOfSales: number | null

	// Доп. метрики для компаний с ИНН
	netProfitMargin: number | null
	ltv: number | null
	operatingCashFlow: number | null
	currentLiquidityRatio: number | string | null
	payrollShare: number | null
	cac: number | null

	// Доп. метрики для синтетических компаний
	syntheticExtra: SyntheticExtraMetrics
}

export interface BusinessProfile {
	sales_model: string | null
	primary_sales_channel: string | null
	tax_regime: string | null
	key_vulnerability: string | null
	seasonality: string | null
	ceo_goal: string | null
}

export interface ProfileCompanyResponse {
	user: UserProfile
	activeCompany: ActiveCompanyDetails
	availableCompanies: AvailableCompanyItem[]
	businessProfile?: BusinessProfile
	metrics: CompanyMetrics
	vulnerabilities: string[]
}

export interface CompanyFormData {
	inn: string
	businessModel: 'B2B' | 'B2C' | 'B2G' | ''
	salesChannel: string
	taxSystem: string
	seasonality: string
	vulnerabilities: string[]
	customVulnerability?: string
	goal: string
}

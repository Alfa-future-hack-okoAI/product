export type UserRole =
	| 'CEO'
	| 'CFO'
	| 'CHIEF_ACCOUNTANT'
	| 'TREASURER'
	| 'OWNER'
	| 'TOP_MANAGER'

export interface UserProfile {
	id: string
	fullName: string
	phone: string
	birthDate?: string // в данных организаторов даты рождения нет
	role: UserRole
	roleTitle?: string // Например, "Финансовый директор"
	city?: string // Например, "г. Москва"
}

export interface AvailableCompanyItem {
	id: string
	name: string
	inn: string
}

export interface ActiveCompanyDetails extends AvailableCompanyItem {
	registrationDate: string
	city: string
	region: string
	orgType: string
	ownershipType: string
	companyGroup?: string | null // Если есть — выводим плашку "группа компаний ...", если нет — скрываем
}

export interface CompanyMetrics {
	okvedNames: string[]
	businessModel: string
	businessModelDescription: string
	headcount: string
	headcountCategory: string
	geography: string
	ftsCountryName: string | null
	geographyDescription: string
	seasonality: string
	salesChannel: string

	// Финансовые показатели; null — показателя нет в данных
	revenue: number | null
	netProfit: number | null
	operatingExpenses: number | null
	costOfSales: number | null
	netProfitMargin: number | null
	ltv: number | null
	operatingCashFlow: number | null
	currentLiquidityRatio: number | null
	payrollShare: number | null
	cac: number | null
	goal: string
}

export interface ProfileCompanyResponse {
	user: UserProfile
	activeCompany: ActiveCompanyDetails
	availableCompanies: AvailableCompanyItem[]
	metrics: CompanyMetrics
	vulnerabilities: string[]
}

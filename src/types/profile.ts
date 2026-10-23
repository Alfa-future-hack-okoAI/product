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
	birthDate: string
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

	// Финансовые показатели
	revenue: number
	netProfit: number
	operatingExpenses: number
	costOfSales: number
	netProfitMargin: number
	ltv: number
	operatingCashFlow: number
	currentLiquidityRatio: number
	payrollShare: number
	cac: number
	goal: string
}

export interface ProfileCompanyResponse {
	user: UserProfile
	activeCompany: ActiveCompanyDetails
	availableCompanies: AvailableCompanyItem[]
	metrics: CompanyMetrics
	vulnerabilities: string[]
}

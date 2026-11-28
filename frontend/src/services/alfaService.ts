import { ALFA_COMPANY_ID, ALFA_DEFAULT_USER, ALFA_DEMO_SESSION_PATH, ALFA_DEMO_USERS } from '@/constants/alfaIntegration'
import type { AuthLoginResponse, AvailableCompanyItem, UserProfile } from '@/types/profile'
import { fetchCurrentUser, fetchUserCompanies, getSavedActiveCompanyId, saveActiveCompanyState } from './profileService'

export const requestLocalAlfaSession = async (userId: string = ALFA_DEFAULT_USER) => {
	const response = await fetch(`${ALFA_DEMO_SESSION_PATH}/${userId}`, { method: 'POST' })
	if (response.status === 404) return null
	if (!response.ok) throw new Error('Не удалось открыть демосессию')
	return response.json() as Promise<AuthLoginResponse>
}

export const selectAlfaCompany = (company: AvailableCompanyItem) => {
	saveActiveCompanyState(company.id, !company.isSynthetic)
}

export const loadAlfaContext = async (signal?: AbortSignal, verifiedUser?: UserProfile) => {
	const user = verifiedUser ?? await fetchCurrentUser(signal)
	const demoUser = ALFA_DEMO_USERS.find(account => account.id === user.externalId)
	const companies = demoUser ? await fetchUserCompanies(signal) : []
	const savedCompanyId = getSavedActiveCompanyId()
	const company = companies.find(item => item.id === savedCompanyId) ??
		companies.find(item => item.id === ALFA_COMPANY_ID) ??
		companies.find(item => item.isSynthetic && item.profileAvailable) ??
		companies[0] ?? null

	return { user, demoUser, companies, company }
}

// import { apiClient } from './apiClient';
import type { ProfileCompanyResponse } from '@/types/profile'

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
		name: 'ООО “Продажа Говна Магнитогорск”',
		inn: '7736050003',
		registrationDate: '2 августа 2002 (24 г.)',
		city: 'Нижний Новгород',
		region: 'Нижегородская обл.',
		orgType: 'ООО',
		ownershipType: 'Частная собственность',
		companyGroup: 'группа компаний “ММЦ”', // Поставь null, чтобы проверить скрытие плашки
	},
	availableCompanies: [
		{
			id: 'SYNTH_U_100234',
			name: 'ООО “Продажа Говна Магнитогорск”',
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

// GET /api/profile/company/{companyId}
export const fetchCompanyProfile = async (
	companyId: string,
): Promise<ProfileCompanyResponse> => {
	// Когда подключишь бэкенд:
	// const { data } = await apiClient.get<ProfileCompanyResponse>(`/api/profile/company/${companyId}`);
	// return data;

	return Promise.resolve(MOCK_PROFILE_DATA)
}

// PATCH /api/profile/company/{companyId}
export const switchActiveCompany = async (companyId: string) => {
	// const { data } = await apiClient.patch(`/api/profile/company/${companyId}`, { activeCompanyId: companyId });
	// return data;
	return Promise.resolve({ activeCompanyId: companyId })
}

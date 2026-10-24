import { useEffect, useState } from 'react'
import type { ProfileCompanyResponse } from '@/types/profile'
import {
	fetchCompanyProfile,
	switchActiveCompany,
} from '@/services/profileService'
import { activeCompany } from '@/services/session'
import { ProfileHeaderCards } from '@/components/profile/ProfileHeaderCards'
import { MetricsGrid } from '@/components/profile/MetricsGrid'

export const ProfilePage = () => {
	const [data, setData] = useState<ProfileCompanyResponse | null>(null)

	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		const company = activeCompany()
		if (!company) return
		fetchCompanyProfile(company.id)
			.then(setData)
			.catch(() =>
				setError('Не удалось загрузить профиль: Account-Service недоступен'),
			)
	}, [])

	const handleSelectCompany = async (companyId: string) => {
		await switchActiveCompany(companyId)
		setData(await fetchCompanyProfile(companyId))
	}

	if (error) return <p className='text-sm text-[#EF3124]'>{error}</p>
	if (!data) return null

	return (
		<div className='bg-[#F2F3F5]'>
			<div className='flex flex-col gap-4'>
				<ProfileHeaderCards
					user={data.user}
					activeCompany={data.activeCompany}
					availableCompanies={data.availableCompanies}
					onSelectCompany={handleSelectCompany}
				/>

				<MetricsGrid
					metrics={data.metrics}
					vulnerabilities={data.vulnerabilities}
				/>
			</div>
		</div>
	)
}

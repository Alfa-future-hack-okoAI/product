import { useEffect, useState } from 'react'
import type { ProfileCompanyResponse } from '@/types/profile'
import {
	fetchCompanyProfile,
	switchActiveCompany,
} from '@/services/profileService'
import { ProfileHeaderCards } from '@/components/profile/ProfileHeaderCards'
import { MetricsGrid } from '@/components/profile/MetricsGrid'

export const ProfilePage = () => {
	const [data, setData] = useState<ProfileCompanyResponse | null>(null)

	useEffect(() => {
		fetchCompanyProfile('SYNTH_U_100234').then(setData)
	}, [])

	const handleSelectCompany = async (companyId: string) => {
		await switchActiveCompany(companyId)
		const updated = await fetchCompanyProfile(companyId)
		const picked = updated.availableCompanies.find(c => c.id === companyId)
		if (picked) {
			setData({
				...updated,
				activeCompany: {
					...updated.activeCompany,
					id: picked.id,
					name: picked.name,
					inn: picked.inn,
				},
			})
		}
	}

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

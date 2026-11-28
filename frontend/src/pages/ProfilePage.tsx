import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ProfileCompanyResponse } from '@/types/profile'
import {
	fetchCompanyProfile,
	switchActiveCompany,
	getSavedActiveCompanyId,
	updateBusinessProfile,
} from '@/services/profileService'
import { ProfileHeaderCards } from '@/components/profile/ProfileHeaderCards'
import { MetricsGrid } from '@/components/profile/MetricsGrid'
import { ProfileSkeleton } from '@/components/profile/ProfileSkeleton'
import { BusinessProfileModal } from '@/components/profile/BusinessProfileModal'
import { AnalysisNotice } from '@/components/analytics/AnalysisNotice'
import { ensureCompanyAnalysis, analysisErrorMessage } from '@/services/preparationService'
import { toast } from 'sonner'
import { ContactsSection } from '@/components/profile/ContactsSection'

export const ProfilePage = () => {
	const [data, setData] = useState<ProfileCompanyResponse | null>(null)
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const [isSwitchingCompany, setIsSwitchingCompany] = useState(false)
	const [editing, setEditing] = useState(false)
	const navigate = useNavigate()

	const prepareCompany = (profile: ProfileCompanyResponse) => {
		if (!profile.activeCompany.aiAvailable) return
		void ensureCompanyAnalysis(profile.activeCompany.id).catch(error => {
			toast.error('Не удалось подготовить аналитику', { description: analysisErrorMessage(error) })
		})
	}

	// Загружаем сохранённую компанию из localStorage
	useEffect(() => {
		const savedId = getSavedActiveCompanyId() || undefined
		let cancelled = false

		fetchCompanyProfile(savedId)
			.then(res => {
				if (cancelled) return
				if (!res.availableCompanies || res.availableCompanies.length === 0) {
					navigate('/profile/add', { replace: true })
					return
				}
				setData(res)
				prepareCompany(res)
			})
			.catch(error => {
				if (!cancelled) setLoadError(analysisErrorMessage(error))
			})
			.finally(() => { if (!cancelled) setIsLoading(false) })
		return () => { cancelled = true }
	}, [navigate])

	if (loadError) return <AnalysisNotice error={loadError} onRetry={() => window.location.reload()} />
	if (isLoading || !data) {
		return (
			<div className='bg-[#F2F3F5]'>
				<ProfileSkeleton />
			</div>
		)
	}

	const handleSelectCompany = async (companyId: string) => {
		if (companyId === data.activeCompany.id) return

		setIsSwitchingCompany(true)
		try {
			await switchActiveCompany(companyId)
			const updated = await fetchCompanyProfile(companyId)
			setData(updated)
			prepareCompany(updated)
		} catch (error) {
			toast.error('Не удалось выбрать компанию', { description: analysisErrorMessage(error) })
		} finally {
			setIsSwitchingCompany(false)
		}
	}

	return (
		<div className='bg-[#F2F3F5]'>
			<div className='flex flex-col gap-3'>
				<ProfileHeaderCards
					user={data.user}
					activeCompany={data.activeCompany}
					availableCompanies={data.availableCompanies}
					onSelectCompany={handleSelectCompany}
					onEditCompany={data.businessProfile ? () => setEditing(true) : undefined}
					onAddCompany={() => navigate('/profile/add')}
				/>
				{editing && data.businessProfile && (
					<BusinessProfileModal
						open
						initial={data.businessProfile}
						onClose={() => setEditing(false)}
						onSave={async value => {
							await updateBusinessProfile(data.activeCompany.id, value, data.activeCompany.aiAvailable)
							setData(await fetchCompanyProfile(data.activeCompany.id))
						}}
					/>
				)}

				{isSwitchingCompany ? (
					<div className='bg-white rounded-3xl p-6 border border-neutral-100 animate-pulse space-y-5'>
						<div className='flex items-center justify-between'>
							<div className='space-y-2'>
								<div className='h-6 w-56 bg-neutral-200/80 rounded-lg' />
								<div className='h-3.5 w-72 bg-neutral-100 rounded-md' />
							</div>
							<div className='h-9 w-36 bg-neutral-100 rounded-xl' />
						</div>

						<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
							{Array.from({ length: 6 }).map((_, idx) => (
								<div
									key={idx}
									className='p-4 rounded-2xl bg-[#F5F5F7]/70 border border-neutral-100 space-y-3'
								>
									<div className='h-3.5 w-28 bg-neutral-200/70 rounded-md' />
									<div className='h-6 w-40 bg-neutral-200 rounded-lg' />
								</div>
							))}
						</div>
					</div>
				) : (
					<MetricsGrid
						metrics={data.metrics}
						vulnerabilities={data.vulnerabilities}
					/>
				)}
				<ContactsSection />
			</div>
		</div>
	)
}

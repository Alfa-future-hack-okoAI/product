import { useState } from 'react'
import { isAxiosError } from 'axios'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Info, ChevronRight } from 'feather-icons-react'
import { CompanyFormSection } from '@/components/profile/CompanyFormSection'
import { createCompanyByInn } from '@/services/profileService'
import type { CompanyFormData } from '@/types/profile'

export const AddCompanyPage = () => {
	const navigate = useNavigate()
	const [errorMessage, setErrorMessage] = useState<string | null>(null)

	const handleCreateSubmit = async (formData: CompanyFormData) => {
		setErrorMessage(null)
		try {
			await createCompanyByInn(formData)
			// После успешного POST /companies новая компания уже сохранена как активная в localStorage
			navigate('/profile', { replace: true })
		} catch (error) {
			const response = isAxiosError(error) ? error.response : undefined
			const status = response?.status
			if (status === 409) {
				setErrorMessage(
					'Компания с этим ИНН уже добавлена в ваш аккаунт (код 409). Выберите её в списке компаний профиля.',
				)
			} else {
				setErrorMessage(
					typeof response?.data?.detail === 'string' ? response.data.detail :
						'Не удалось загрузить реквизиты компании по ИНН. Проверьте корректность ИНН и попробуйте снова.',
				)
			}
		}
	}

	return (
		<div className='bg-[#F2F3F5] min-h-screen py-4'>
			<div className='w-full max-w-2xl mx-auto flex flex-col gap-3'>
				{/* Хлебные крошки */}
				<nav className='flex items-center gap-1.5 text-sm text-neutral-400 px-2'>
					<button
						type='button'
						onClick={() => navigate('/profile')}
						className='hover:text-[#EF3124] transition-colors cursor-pointer font-medium'
					>
						личный кабинет
					</button>
					<ChevronRight className='w-4 h-4 text-neutral-300 shrink-0' />
					<span className='text-[#222224] font-medium'>
						добавить компанию по ИНН
					</span>
				</nav>

				{/* Предупреждение о том, что ML-аналитика для компаний по ИНН в разработке */}
				<div className='rounded-2xl border border-amber-300/80 bg-[#FFF9EB] px-4 py-3 text-xs text-[#222224] flex items-start gap-2.5'>
					<Info className='w-4 h-4 text-amber-600 shrink-0 mt-0.5' />
					<div className='leading-relaxed'>
						<span className='font-semibold'>Обратите внимание:</span> реквизиты
						и последняя доступная отчётность подтягиваются автоматически через
						сервис Чекко. ML-аналитика и ИИ-рекомендации для компаний,
						добавленных вручную по ИНН, сейчас находятся в разработке (из-за
						ограниченного объёма транзакционных данных).
					</div>
				</div>

				{/* Вывод ошибки 409 или сетевой ошибки */}
				{errorMessage && (
					<div className='rounded-2xl border border-[#EF3124]/40 bg-[#FFE8E6] px-4 py-3 text-xs text-[#900013] flex items-start gap-2.5'>
						<AlertCircle className='w-4 h-4 text-[#EF3124] shrink-0 mt-0.5' />
						<span className='font-medium leading-relaxed'>{errorMessage}</span>
					</div>
				)}

				<CompanyFormSection
					mode='create'
					onSubmit={handleCreateSubmit}
					onCancelOrLogout={() => navigate('/profile')}
				/>
			</div>
		</div>
	)
}

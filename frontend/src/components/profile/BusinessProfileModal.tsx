import { useState } from 'react'
import { ModalDesktop } from '@alfalab/core-components-modal/desktop'
import { BUSINESS_PROFILE_FIELDS } from '@/services/profileService'
import type { BusinessProfile } from '@/types/profile'

// Бизнес-профиль компании — шесть полей, которые пользователь дополняет сам
// (PATCH /companies/{id} Account-Service). ML учитывает их в карточках:
// налоговый режим, модель продаж, сезонность, цель, главная уязвимость.
interface BusinessProfileModalProps {
	open: boolean
	initial: BusinessProfile
	onClose: () => void
	onSave: (value: BusinessProfile) => Promise<void>
}

export const BusinessProfileModal = ({
	open,
	initial,
	onClose,
	onSave,
}: BusinessProfileModalProps) => {
	const [value, setValue] = useState<BusinessProfile>(initial)
	const [saving, setSaving] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const save = async () => {
		setSaving(true)
		setError(null)
		try {
			await onSave(value)
			onClose()
		} catch {
			setError('Не удалось сохранить: Account-Service недоступен')
		} finally {
			setSaving(false)
		}
	}

	return (
		<ModalDesktop open={open} onClose={onClose}>
			<ModalDesktop.Header hasCloser title='Бизнес-профиль компании' />
			<ModalDesktop.Content>
				<p className='text-sm text-neutral-500 mb-4'>
					Око учитывает эти данные в оценке новостей. Профиль общий для всех
					пользователей компании.
				</p>
				<div className='flex flex-col gap-3'>
					{BUSINESS_PROFILE_FIELDS.map(f => {
						const current = value[f.key]
						return (
						<label key={f.key} className='flex flex-col gap-1 text-sm'>
							<span className='font-medium text-[#222224]'>{f.title}</span>
							<select
								className='input-styles rounded-xl px-3 py-2'
								value={current ?? ''}
								onChange={e =>
									setValue(v => ({ ...v, [f.key]: e.target.value || null }))
								}
							>
								<option value=''>не указано</option>
								{current && !f.options[current] && (
									<option value={current}>{current}</option>
								)}
								{Object.entries(f.options).map(([code, label]) => (
									<option key={code} value={code}>
										{label}
									</option>
								))}
							</select>
						</label>
						)
					})}
				</div>
				{error && <p className='mt-3 text-sm text-[#EF3124]'>{error}</p>}
				<div className='mt-5 flex gap-2 justify-end'>
					<button
						type='button'
						onClick={onClose}
						className='button-outline rounded-xl px-4 text-sm'
					>
						Отмена
					</button>
					<button
						type='button'
						onClick={save}
						disabled={saving}
						className='button-filled rounded-xl px-4 text-sm disabled:opacity-50'
					>
						{saving ? 'Сохраняем…' : 'Сохранить'}
					</button>
				</div>
			</ModalDesktop.Content>
		</ModalDesktop>
	)
}

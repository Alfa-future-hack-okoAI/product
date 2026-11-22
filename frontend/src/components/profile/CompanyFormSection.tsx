import { useState, useMemo } from 'react'
import { RadioGroup } from '@alfalab/core-components-radio-group'
import { Radio } from '@alfalab/core-components-radio'
import { Checkbox } from '@alfalab/core-components-checkbox'
import { Check, X, ChevronDown, ChevronRight } from 'feather-icons-react'
import type { CompanyFormData } from '@/types/profile'

export type CompanyFormMode = 'onboarding' | 'create' | 'edit'

interface CompanyFormSectionProps {
	mode: CompanyFormMode
	initialData?: CompanyFormData
	companyName?: string
	onSubmit: (data: CompanyFormData) => Promise<void> | void
	onCancelOrLogout: () => void
}

const SALES_CHANNELS = [
	'Прямые продажи',
	'Онлайн-продажи',
	'Маркетплейсы',
	'Партнёрские продажи',
	'Соцсети и мессенджеры',
]

const TAX_SYSTEMS = [
	'ОСНО (Общая система налогообложения)',
	'УСН «Доходы» (6%)',
	'УСН «Доходы минус расходы» (15%)',
	'АУСН (Автоматизированная УСН)',
	'ПСН (Патентная система)',
]

const SEASONALITY_OPTIONS = [
	'Равномерный спрос весь год',
	'Пик летом/весной',
	'Пик осенью/зимой/к Новому году',
]

const VULNERABILITY_OPTIONS = [
	'Зависимость от импорта/курса валют',
	'Высокая доля кредитов/лизинга',
	'1–2 крупных клиента дают >50% выручки',
	'Свой вариант',
]

const GOAL_OPTIONS = [
	'Агрессивный рост и масштабирование',
	'Удержание позиций и оптимизация расходов',
	'Выход из убытков / решение проблем с кассой',
	'Не указывать',
]

const DEFAULT_FORM: CompanyFormData = {
	inn: '',
	businessModel: 'B2B',
	salesChannel: '',
	taxSystem: '',
	seasonality: 'Равномерный спрос весь год',
	vulnerabilities: ['Зависимость от импорта/курса валют'],
	customVulnerability: '',
	goal: 'Агрессивный рост и масштабирование',
}

export const CompanyFormSection = ({
	mode,
	initialData,
	companyName,
	onSubmit,
	onCancelOrLogout,
}: CompanyFormSectionProps) => {
	const [form, setForm] = useState<CompanyFormData>(initialData ?? DEFAULT_FORM)
	const [isSubmitting, setIsSubmitting] = useState(false)

	// Валидация: Блок 1 (ИНН 10 или 12 цифр) и Блок 2 (все 4 поля) обязательны
	const isMandatoryValid = useMemo(() => {
		const cleanInn = form.inn.trim()
		const block1Valid = cleanInn.length === 10 || cleanInn.length === 12

		const block2Valid =
			form.businessModel !== '' &&
			form.salesChannel.trim() !== '' &&
			form.taxSystem.trim() !== '' &&
			form.seasonality.trim() !== ''

		return block1Valid && block2Valid
	}, [form])

	const toggleVulnerability = (item: string, checked: boolean) => {
		setForm(prev => {
			const exists = prev.vulnerabilities.includes(item)
			const next = checked
				? exists
					? prev.vulnerabilities
					: [...prev.vulnerabilities, item]
				: prev.vulnerabilities.filter(v => v !== item)
			return { ...prev, vulnerabilities: next }
		})
	}

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!isMandatoryValid || isSubmitting) return
		setIsSubmitting(true)
		try {
			await onSubmit(form)
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<div className='w-full max-w-2xl mx-auto flex flex-col gap-3'>
			{mode === 'edit' && (
				<nav className='flex items-center gap-1.5 text-sm text-neutral-400 px-2'>
					<button
						type='button'
						onClick={onCancelOrLogout}
						className='hover:text-[#EF3124] transition-colors cursor-pointer font-medium'
					>
						личный кабинет
					</button>
					<ChevronRight className='w-4 h-4 text-neutral-300 shrink-0' />
					<span className='text-[#222224] font-medium truncate'>
						редактировать компанию «{companyName || 'Компания'}»
					</span>
				</nav>
			)}

			<form onSubmit={handleSubmit} className='company-form-card'>
				{/* Заголовок карточки */}
				<div className='text-center'>
					{mode === 'edit' ? (
						<h1 className='text-2xl sm:text-[26px] font-semibold text-[#222224] leading-snug'>
							редактирование профиля <br />
							<span className='inline-block px-3 pt-1 rounded-full bg-[#FFE8E6] text-[#222224]'>
								{companyName || 'вашего бизнеса'}
							</span>
						</h1>
					) : (
						<h1 className='text-2xl sm:text-[26px] font-semibold text-[#222224] leading-snug'>
							добро пожаловать! <br />
							давайте заполним профиль{' '}
							<span className='inline-block px-3 pt-1 rounded-full bg-[#FFE8E6] text-[#222224]'>
								вашего бизнеса
							</span>
						</h1>
					)}
				</div>

				{/* ================= БЛОК 1 (ОБЯЗАТЕЛЬНЫЙ): Введите ИНН ================= */}
				<section className='flex flex-col gap-2'>
					<div>
						<h2 className='text-[18px] font-semibold text-[#222224]'>
							Введите ИНН
						</h2>
						<p className='text-xs text-neutral-400 mt-0.5 mb-3 leading-snug'>
							так мы загрузим основную информацию о компании, вам останется лишь
							заполнить дополнительные поля
						</p>
					</div>
					<input
						type='text'
						inputMode='numeric'
						maxLength={12}
						value={form.inn}
						onChange={e =>
							setForm({ ...form, inn: e.target.value.replace(/\D/g, '') })
						}
						placeholder='например, 7736050003'
						className='alfa-gray-input tabular-nums'
					/>
				</section>

				<hr className='border-neutral-200/80' />

				{/* ================= БЛОК 2 (ОБЯЗАТЕЛЬНЫЙ): Еще пара деталей... ================= */}
				<section className='space-y-6'>
					<div>
						<h2 className='text-[18px] font-semibold text-[#222224]'>
							Еще пара деталей...
						</h2>
						<p className='text-xs text-neutral-400 mt-0.5'>
							укажите еще несколько показателей для улучшения точностей
							рекомендаций ии
						</p>
					</div>

					{/* 2.1 Реальная модель продаж (Горизонтальное радио Alfa UI Kit) */}
					<div className='flex flex-col gap-2'>
						<div>
							<div className='text-[17px] font-semibold text-[#222224]'>
								Реальная модель продаж
							</div>
							<p className='text-xs text-neutral-400 mt-0.5 mb-2.5'>
								определяет структуру ваших договоров, платежей и тип клиента
							</p>
						</div>
						<RadioGroup
							direction='horizontal'
							value={form.businessModel}
							onChange={(_, payload) =>
								setForm({
									...form,
									businessModel:
										payload.value as CompanyFormData['businessModel'],
								})
							}
						>
							<Radio size={20} label='B2B' value='B2B' />
							<Radio size={20} label='B2C' value='B2C' />
							<Radio size={20} label='B2G' value='B2G' />
						</RadioGroup>
					</div>

					{/* 2.2 Основной канал продаж (Выпадающий список) */}
					<div className='flex flex-col gap-2'>
						<div>
							<div className='text-[17px] font-semibold text-[#222224]'>
								Основной канал продаж
							</div>
							<p className='text-xs text-neutral-400 mt-0.5 mb-2.5'>
								помогает точно учесть комиссии площадок, логистику и наценки
							</p>
						</div>
						<div className='relative'>
							<select
								value={form.salesChannel}
								onChange={e =>
									setForm({ ...form, salesChannel: e.target.value })
								}
								className='alfa-gray-input appearance-none pr-10 cursor-pointer'
							>
								<option value='' disabled>
									выберите основной канал продаж
								</option>
								{SALES_CHANNELS.map(ch => (
									<option key={ch} value={ch}>
										{ch}
									</option>
								))}
							</select>
							<ChevronDown className='w-5 h-5 text-neutral-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none' />
						</div>
					</div>

					{/* 2.3 Применяемая система налогообложения (Выпадающий список) */}
					<div className='flex flex-col gap-2'>
						<div>
							<div className='text-[17px] font-semibold text-[#222224]'>
								Применяемая система налогообложения
							</div>
							<p className='text-xs text-neutral-400 mt-0.5 mb-2.5'>
								нужна для верного расчета чистой прибыли без налоговых ошибок
							</p>
						</div>
						<div className='relative'>
							<select
								value={form.taxSystem}
								onChange={e => setForm({ ...form, taxSystem: e.target.value })}
								className='alfa-gray-input appearance-none pr-10 cursor-pointer'
							>
								<option value='' disabled>
									выберите вашу систему налогообложения
								</option>
								{TAX_SYSTEMS.map(tax => (
									<option key={tax} value={tax}>
										{tax}
									</option>
								))}
							</select>
							<ChevronDown className='w-5 h-5 text-neutral-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none' />
						</div>
					</div>

					{/* 2.4 Сезонность (Вертикальное радио Alfa UI Kit) */}
					<div className='flex flex-col gap-2'>
						<div>
							<div className='text-[17px] font-semibold text-[#222224]'>
								Сезонность
							</div>
							<p className='text-xs text-neutral-400 mt-0.5 mb-2.5'>
								страхует от ложной тревоги во время сезонного спада спроса
							</p>
						</div>
						<RadioGroup
							direction='vertical'
							value={form.seasonality}
							onChange={(_, payload) =>
								setForm({ ...form, seasonality: payload.value })
							}
						>
							{SEASONALITY_OPTIONS.map(opt => (
								<Radio key={opt} size={20} label={opt} value={opt} />
							))}
						</RadioGroup>
					</div>
				</section>

				<hr className='border-neutral-200/80' />

				{/* ================= БЛОК 3 (НЕОБЯЗАТЕЛЬНЫЙ): Остался последний шаг* ================= */}
				<section className='space-y-6'>
					<div>
						<h2 className='text-[18px] font-semibold text-[#222224]'>
							Остался последний шаг*
						</h2>
						<p className='text-xs text-neutral-400 mt-0.5 leading-snug'>
							*поля ниже не обязательны для заполнения, однако они помогут нам
							улучшить качество рекомендаций
						</p>
					</div>

					{/* 3.1 Ключевая уязвимость/зависимость бизнеса (Чекбоксы в 2 колонки) */}
					<div className='flex flex-col gap-2'>
						<div>
							<div className='text-[17px] font-semibold text-[#222224]'>
								Ключевая уязвимость/зависимость бизнеса
							</div>
							<p className='text-xs text-neutral-400 mt-0.5 mb-3'>
								чтобы вовремя предупреждать о рисках из новостей и скачках рынка
							</p>
						</div>
						<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
							{VULNERABILITY_OPTIONS.map(vuln => (
								<Checkbox
									key={vuln}
									size={20}
									label={vuln}
									checked={form.vulnerabilities.includes(vuln)}
									onChange={(_, payload) =>
										toggleVulnerability(vuln, payload.checked)
									}
								/>
							))}
						</div>

						{/* Дополнительный инпут, если отмечен "Свой вариант" */}
						{form.vulnerabilities.includes('Свой вариант') && (
							<input
								type='text'
								value={form.customVulnerability ?? ''}
								onChange={e =>
									setForm({ ...form, customVulnerability: e.target.value })
								}
								placeholder='Опишите ваш фактор риска или зависимость...'
								className='alfa-gray-input mt-3'
							/>
						)}
					</div>

					{/* 3.2 Главная цель владельца на ближайший год (Вертикальное радио) */}
					<div className='flex flex-col gap-2'>
						<div>
							<div className='text-[17px] font-semibold text-[#222224]'>
								Главная цель владельца на ближайший год
							</div>
							<p className='text-xs text-neutral-400 mt-0.5 mb-2.5'>
								задает вектор аналитики — агрессивный рост, оптимизация расходов
								или выход в плюс
							</p>
						</div>
						<RadioGroup
							direction='vertical'
							value={form.goal}
							onChange={(_, payload) =>
								setForm({ ...form, goal: payload.value })
							}
						>
							{GOAL_OPTIONS.map(g => (
								<Radio key={g} size={20} label={g} value={g} />
							))}
						</RadioGroup>
					</div>
				</section>

				{/* ================= КНОПКИ ДЕЙСТВИЙ ================= */}
				<div className='pt-2 flex flex-col gap-2.5'>
					<button
						type='submit'
						disabled={!isMandatoryValid || isSubmitting}
						className='btn-alfa-full-red max-h-[50px]'
					>
						<Check className='w-4 h-4' />
						<span>
							{mode === 'edit'
								? 'Сохранить'
								: mode === 'onboarding'
									? 'Создать компанию'
									: 'Продолжить'}
						</span>
					</button>

					<button
						type='button'
						onClick={onCancelOrLogout}
						className='btn-alfa-full-outline max-h-[50px]'
					>
						<X className='w-4 h-4' />
						<span>{mode === 'onboarding' ? 'Выход' : 'Отмена'}</span>
					</button>
				</div>
			</form>
		</div>
	)
}

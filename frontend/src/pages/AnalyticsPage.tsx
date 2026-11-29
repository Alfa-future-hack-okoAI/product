import { useCallback, useEffect, useState, useMemo, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronDown, RefreshCw } from 'feather-icons-react'
import type { FilterStatus, NewsSummaryResponse } from '@/types/analytics'
import type { TimePeriod } from '@/types/news'
import { fetchNewsSummary } from '@/services/analyticsService'
import { getSavedActiveCompanyId, isSavedCompanyAddedByInn } from '@/services/profileService'
import { HighlightCard } from '@/components/analytics/HighlightCard'
import { cn } from '@/lib/utils'
import okoLogoAi from '@/assets/oko-logo-ai.svg'
import { revalidatePresentation, analysisErrorMessage } from '@/services/preparationService'
import { AnalysisNotice } from '@/components/analytics/AnalysisNotice'

const FILTER_TABS: { key: FilterStatus; label: string }[] = [
	{ key: 'all', label: 'все' },
	{ key: 'high_risk', label: 'риски' },
	{ key: 'opportunity', label: 'возможности' },
	{ key: 'unaccounted', label: 'не учтено' },
]

const PERIOD_OPTIONS: { value: TimePeriod; label: string }[] = [
	{ value: '24h', label: '24 ч' },
	{ value: '3d', label: '3 д' },
	{ value: '7d', label: '7 д' },
]

export const AnalyticsSummaryPage = () => {
	const [searchParams, setSearchParams] = useSearchParams()
	const navigate = useNavigate()

	// Проверяем, добавлена ли активная компания через ИНН
	const isInnCompany = isSavedCompanyAddedByInn()

	const initialPeriod = searchParams.get('period') ?? localStorage.getItem('selected_period')
	const period = PERIOD_OPTIONS.find(option => option.value === initialPeriod)?.value ?? '7d'
	const requestId = searchParams.get('requestId') ?? undefined
	const setPeriod = (nextPeriod: TimePeriod) => setSearchParams({ period: nextPeriod }, { replace: true })
	// «К разбору» из дайджеста: ?card=<cardId>&news=<newsId> — карточка раскрыта, страница прокручена к ней
	const focusCard = searchParams.get('card')
	const focusNews = searchParams.get('news')?.replaceAll('-', '')
	const [data, setData] = useState<NewsSummaryResponse | null>(null)
	const [isLoading, setIsLoading] = useState(!isInnCompany)
	const [isRefreshing, setIsRefreshing] = useState(false)
	const [activeFilter, setActiveFilter] = useState<FilterStatus>('all')
	const [periodDropdownOpen, setPeriodDropdownOpen] = useState(false)
	const dropdownRef = useRef<HTMLDivElement>(null)
	const requestSequence = useRef(0)
	const [error, setError] = useState('')

	const activeCompanyId = getSavedActiveCompanyId()

	const loadSummary = useCallback(async (force = false) => {
		if (isInnCompany || !activeCompanyId) return
		const sequence = ++requestSequence.current
		setError('')
		setIsLoading(!force)
		setIsRefreshing(force)
		if (!force) setData(null)
		try {
			if (force && !requestId) await revalidatePresentation(activeCompanyId, true)
			const res = await fetchNewsSummary(activeCompanyId, period, requestId, { waitForPreparation: false })
			if (sequence === requestSequence.current) setData(res)
			if (!force && !requestId) void revalidatePresentation(activeCompanyId).then(async updated => {
				if (!updated || sequence !== requestSequence.current) return
				const refreshed = await fetchNewsSummary(activeCompanyId, period, undefined, { waitForPreparation: false })
				if (sequence === requestSequence.current) setData(refreshed)
			}).catch(() => undefined)
		} catch (error) {
			if (sequence === requestSequence.current) setError(analysisErrorMessage(error))
		} finally {
			if (sequence === requestSequence.current) {
				setIsLoading(false)
				setIsRefreshing(false)
			}
		}
	}, [isInnCompany, activeCompanyId, period, requestId])

	// Перезапрашиваем GET /v1/summary при каждой смене period или компании
	useEffect(() => {
		if (isInnCompany) return
		if (!activeCompanyId) { navigate('/profile', { replace: true }); return }
		localStorage.setItem('selected_period', period)
		// eslint-disable-next-line react-hooks/set-state-in-effect -- запуск загрузки аналитики для текущего периода
		void loadSummary()
		// eslint-disable-next-line react-hooks/exhaustive-deps -- номер запроса, а не ссылка на DOM
		return () => { requestSequence.current++ }
	}, [period, activeCompanyId, isInnCompany, loadSummary, navigate])

	// Закрытие дропдауна по клику вне
	useEffect(() => {
		const handleClickOutside = (e: MouseEvent) => {
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(e.target as Node)
			) {
				setPeriodDropdownOpen(false)
			}
		}
		if (periodDropdownOpen) {
			document.addEventListener('mousedown', handleClickOutside)
		}
		return () => document.removeEventListener('mousedown', handleClickOutside)
	}, [periodDropdownOpen])

	const focusId = data?.highlights.find(item => item.id === focusCard || (!!focusNews && item.newsId.replaceAll('-', '') === focusNews))?.id
	useEffect(() => {
		if (focusId) document.getElementById(`card-${focusId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
	}, [focusId])

	const filteredHighlights = useMemo(() => {
		if (!data) return []
		if (activeFilter === 'all') return data.highlights
		return data.highlights.filter(item => item.status === activeFilter)
	}, [data, activeFilter])

	const currentPeriodLabel =
		PERIOD_OPTIONS.find(p => p.value === period)?.label ?? '7 д'

	// Если компания добавлена через ИНН — выводим плашку о том, что аналитика в разработке
	if (isInnCompany) {
		return (
			<div className='bg-[#F2F3F5]'>
				<div className='mx-auto flex flex-col gap-5'>
					<div className='bg-white rounded-2xl text-center border border-neutral-100 flex flex-col items-center justify-center min-h-[70vh]'>
						<div className='w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mb-4'>
							<span className='text-2xl'>🛠️</span>
						</div>
						<h3 className='text-lg font-semibold text-[#222224] mb-2'>
							Аналитика в разработке
						</h3>
						<p className='text-sm text-neutral-500 max-w-sm'>
							Эта компания была добавлена по ИНН. Для построения ML-сводки и
							работы с ИИ пока недостаточно транзакционных данных — функционал
							находится в разработке.
						</p>
					</div>
				</div>
			</div>
		)
	}

	if (error && !data) return <AnalysisNotice error={error} onRetry={() => loadSummary(true)} />
	if (isLoading || !data) {
		return (
			<div className='min-h-screen bg-[#F2F3F5] space-y-5 animate-pulse'>
				<AnalysisNotice message='Загружаем аналитику компании…' />
				<div className='summary-section space-y-3'>
					<div className='h-7 w-56 bg-neutral-200 rounded-lg' />
					<div className='h-24 w-full bg-neutral-100 rounded-2xl' />
					<div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
						<div className='h-12 bg-neutral-100 rounded-2xl' />
						<div className='h-12 bg-neutral-100 rounded-2xl' />
						<div className='h-12 bg-neutral-100 rounded-2xl' />
					</div>
				</div>
			</div>
		)
	}

	const emptyReport = requestId && data.highlights.length === 0

	return (
		<div className='bg-[#F2F3F5]'>
			<div className='mx-auto flex flex-col gap-5'>
				{error && <AnalysisNotice error={error} onRetry={() => loadSummary(true)} />}
				{/* Верхний блок: Аналитика компании + переключатель периода */}
				<section className='summary-section flex flex-col gap-3'>
					<div className='flex items-center justify-between'>
						<div className='flex items-center gap-2 text-xl font-semibold text-[#222224]'>
							<h1>Аналитика компании</h1>
							<span className='text-neutral-400'>•</span>

							{/* Селектор периода (24 ч / 3 д / 7 д) */}
							<div className='relative' ref={dropdownRef}>
								<button
									type='button'
									onClick={() => setPeriodDropdownOpen(prev => !prev)}
									className='inline-flex items-center gap-1 text-xl font-medium text-[#222224] hover:text-[#EF3124] transition-colors cursor-pointer'
								>
									<span>{currentPeriodLabel}</span>
									<ChevronDown
										className={cn(
											'w-4 h-4 transition-transform duration-200',
											periodDropdownOpen && 'rotate-180',
										)}
									/>
								</button>

								{periodDropdownOpen && (
									<div className='absolute left-0 overflow-hidden top-8 z-20 w-24 rounded-xl bg-white shadow-lg border border-neutral-200/80 text-sm font-normal'>
										{PERIOD_OPTIONS.map(opt => (
											<button
												key={opt.value}
												type='button'
												onClick={() => {
													setPeriod(opt.value)
													setPeriodDropdownOpen(false)
												}}
												className={cn(
													'w-full text-left px-3 py-1.5 hover:bg-neutral-100 transition-colors cursor-pointer',
													period === opt.value &&
														'text-[#EF3124] font-medium bg-[#FFF0EF]/60',
												)}
											>
												{opt.label}
											</button>
										))}
									</div>
								)}
							</div>
						</div>

						<div className='flex items-center gap-2'>
							<span className='px-3 py-1 rounded-full bg-[#F2F3F5] text-[#222224] text-xs font-medium tabular-nums'>
								{data.calculatedAt}
							</span>
							<button
								type='button'
								onClick={() => void loadSummary(true)}
								disabled={isRefreshing}
								title='Обновить аналитику'
								className='w-6 h-6 rounded-full bg-[#F2F3F5] border border-neutral-300 inline-flex items-center justify-center text-neutral-700 hover:border-[#222224] hover:bg-neutral-200 transition-colors cursor-pointer'
							>
								<RefreshCw className={cn('w-3.5 h-3.5', isRefreshing && 'animate-spin')} />
							</button>
						</div>
					</div>

					{/* Карточка профиля компании */}
					<div className='rounded-2xl border border-[#EFEFEF] bg-[#FBFBFB] p-4'>
						<div className='text-base font-medium flex items-center justify-start text-[#222224] mb-3 min-w-0'>
							<span className='shrink-0'>{data.company.name}</span>
							{data.company.description && (
								<>
									<span className='mx-2 text-[#222224] shrink-0'>•</span>
									<span
										className='truncate min-w-0'
										title={data.company.description}
									>
										{data.company.description}
									</span>
								</>
							)}
						</div>
						<div className='flex flex-wrap gap-2'>
							{data.company.tags.map(tag => (
								<span
									key={tag}
									className='px-3 py-0.5 rounded-full bg-[#F2F3F5] text-[#222224] text-xs lowercase font-medium'
								>
									{tag}
								</span>
							))}
						</div>
					</div>

					{/* Счетчики: Риски, Возможности, Всего */}
					<div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
						<div className='flex items-center justify-between px-4 py-2 rounded-2xl border border-[#EFEFEF] bg-[#FBFBFB]'>
							<span className='text-base font-medium text-[#222224]'>
								Риски
							</span>
							<span className='text-lg font-semibold text-[#FF2626] tabular-nums'>
								{data.counters.highRisks}
							</span>
						</div>
						<div className='flex items-center justify-between px-4 py-2 rounded-2xl border border-[#EFEFEF] bg-[#FBFBFB]'>
							<span className='text-base font-medium text-[#222224]'>
								Возможности
							</span>
							<span className='text-lg font-semibold text-[#0ACB5B] tabular-nums'>
								{data.counters.opportunities}
							</span>
						</div>
						<div className='flex items-center justify-between px-4 py-2 rounded-2xl border border-[#EFEFEF] bg-[#FBFBFB]'>
							<span className='text-base font-medium text-[#222224]'>
								Всего
							</span>
							<span className='text-lg font-semibold text-neutral-500 tabular-nums'>
								{data.counters.totalEvents}
							</span>
						</div>
					</div>
				</section>

				{/* Основной блок: Самое важное */}
				<section className='summary-section'>
					<div className='flex flex-wrap items-center justify-between gap-4 mb-5'>
						<div className='flex flex-wrap items-center gap-2'>
							<h2 className='font-semibold text-[#222224] mr-2'>
								Самое важное
							</h2>
							{FILTER_TABS.map(tab => (
								<button
									key={tab.key}
									type='button'
									onClick={() => setActiveFilter(tab.key)}
									className={cn(
										'filter-tab',
										activeFilter === tab.key
											? 'filter-tab-active'
											: 'filter-tab-inactive',
									)}
								>
									{tab.label}
								</button>
							))}
						</div>
						<div className='ai-button-container'>
							<button
								type='button'
								// чат покажет эту же аналитику текстом и предложит вопросы
								onClick={() => {
									const params = new URLSearchParams({ from: 'analytics', period })
									if (requestId) params.set('requestId', requestId)
									navigate(`/ai?${params}`)
								}}
								className='ai-button'
							>
								<img
									src={okoLogoAi}
									alt=''
									className='w-3.5 h-3.5 mb-1 object-contain shrink-0'
								/>
								<span className='bg-oko-gradient bg-clip-text text-transparent font-medium leading-normal'>
									Обсудить с ии
								</span>
							</button>
						</div>
					</div>

					{/* Список карточек аналитики или пустой стейт */}
					{filteredHighlights.length === 0 ? (
						<div className='bg-white rounded-2xl p-12 text-center border border-neutral-100 flex flex-col items-center justify-center min-h-[45vh]'>
							<div className='w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mb-4'>
								<span className='text-2xl'>📰</span>
							</div>
							<h3 className='text-lg font-semibold text-[#222224] mb-2'>
								{emptyReport ? 'Отчёт готов' : 'Новостей пока нет'}
							</h3>
							<p className='text-sm text-neutral-500 max-w-sm'>
								{emptyReport
									? 'За выбранный период нет карточек для вашей компании и роли.'
									: `За выбранный период (${currentPeriodLabel}) релевантных новостей не найдено. Попробуйте изменить период или обновить список позже.`}
							</p>
							{period !== '7d' && <button type='button' className='mt-4 underline' onClick={() => setPeriod('7d')}>Показать за 7 дней</button>}
						</div>
					) : (
						<div className='flex flex-col gap-4'>
							{filteredHighlights.map((item, index) => (
								<HighlightCard key={item.id} item={item} index={index}
									defaultOpen={item.id === focusCard || (!!focusNews && item.newsId.replaceAll('-', '') === focusNews)} />
							))}
						</div>
					)}
				</section>
			</div>
		</div>
	)
}

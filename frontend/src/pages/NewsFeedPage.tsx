import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, RefreshCw } from 'feather-icons-react'
import type { NewsFeedItem, TimePeriod } from '@/types/news'
import { fetchNewsFeed, triggerPeriodReport } from '@/services/newsService.ts'
import { activeCompany } from '@/services/session'
import { NewsFeedCard } from '@/components/news/NewsFeedCard'
import { NewsFeedSkeleton } from '@/components/news/NewsFeedSkeleton'
import { cn } from '@/lib/utils'
import okoLogoAi from '@/assets/oko-logo-ai.svg'

const PERIOD_OPTIONS: { value: TimePeriod; label: string }[] = [
	{ value: '24h', label: '24 ч' },
	{ value: '3d', label: '3 д' },
	{ value: '7d', label: '7 д' },
]

export const NewsFeedPage = () => {
	const navigate = useNavigate()
	const [items, setItems] = useState<NewsFeedItem[]>([])
	const [period, setPeriod] = useState<TimePeriod>('24h')
	const [isLoading, setIsLoading] = useState(true)
	const [isRefreshing, setIsRefreshing] = useState(false)
	const [isGenerating, setIsGenerating] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const [periodDropdownOpen, setPeriodDropdownOpen] = useState(false)
	const dropdownRef = useRef<HTMLDivElement>(null)

	// ML знает компанию по U_* из датасета, роль — должность пользователя в ней
	const company = activeCompany()
	const activeCompanyId = company?.externalId ?? ''
	const role = company?.role

	const loadFeed = async (selectedPeriod: TimePeriod, showSkeleton = true) => {
		if (showSkeleton) setIsLoading(true)
		setIsRefreshing(true)
		setError(null)
		try {
			const data = await fetchNewsFeed(activeCompanyId, selectedPeriod, role)
			setItems(data)
		} catch {
			setError('Не удалось загрузить ленту: ML-сервис недоступен')
		} finally {
			setIsLoading(false)
			setIsRefreshing(false)
		}
	}

	useEffect(() => {
		loadFeed(period, true)
		// eslint-disable-next-line react-hooks/exhaustive-deps -- компания меняется только через профиль, со сменой страницы
	}, [period])

	useEffect(() => {
		const handleClickOutside = (e: MouseEvent) => {
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(e.target as Node)
			) {
				setPeriodDropdownOpen(false)
			}
		}
		if (periodDropdownOpen)
			document.addEventListener('mousedown', handleClickOutside)
		return () => document.removeEventListener('mousedown', handleClickOutside)
	}, [periodDropdownOpen])

	// Нажатие на "ai ↗" у конкретной новости -> редирект в чат; первый вопрос
	// по этой новости отправляет сама страница чата, чтобы показать ответ
	const handleDiscussSingleNews = (item: NewsFeedItem) => {
		navigate(
			`/ai?contextFeedItemId=${encodeURIComponent(item.id)}&title=${encodeURIComponent(item.title)}`,
		)
	}

	// Нажатие на "отчет за период" -> запуск анализа всех новостей за период
	const handleGeneratePeriodReport = async () => {
		setIsGenerating(true)
		try {
			await triggerPeriodReport(activeCompanyId, period, role)
		} catch {
			// сводка всё равно откроется — с уже построенными карточками
		} finally {
			setIsGenerating(false)
		}
		navigate(`/analytics?period=${period}`)
	}

	const currentPeriodLabel =
		PERIOD_OPTIONS.find(p => p.value === period)?.label ?? '24 ч'

	return (
		<div className='min-h-screen'>
			<div className='max-w-5xl mx-auto'>
				<section className='summary-section'>
					{/* Верхняя панель: Заголовок + фильтр времени слева, кнопки справа */}
					<div className='flex flex-wrap items-center justify-between gap-4 mb-5'>
						<div className='flex items-center gap-2 text-lg font-semibold text-[#222224]'>
							<h1>Лента новостей</h1>
							<span className='text-neutral-400'>•</span>

							{/* Селектор периода (24 ч / 3 д / 7 д) */}
							<div className='relative' ref={dropdownRef}>
								<button
									type='button'
									onClick={() => setPeriodDropdownOpen(prev => !prev)}
									className='inline-flex items-center gap-1 text-lg font-medium text-[#222224] hover:text-[#EF3124] transition-colors cursor-pointer'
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

						{/* Правые кнопки: Обновить + Отчет за период */}
						<div className='flex items-center gap-2'>
							<button
								type='button'
								onClick={() => loadFeed(period, true)}
								disabled={isRefreshing}
								title='Обновить ленту новостей'
								className='w-8 h-8 rounded-[12px] border border-neutral-300 inline-flex items-center justify-center text-neutral-700 hover:border-[#222224] hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50'
							>
								<RefreshCw
									className={cn('w-3.5 h-3.5', isRefreshing && 'animate-spin')}
								/>
							</button>
							<div className='ai-button-container'>
								<button
									type='button'
									onClick={handleGeneratePeriodReport}
									disabled={isGenerating}
									className='ai-button disabled:opacity-60'
								>
									<img
										src={okoLogoAi}
										alt=''
										className='w-3.5 h-3.5 object-contain shrink-0'
									/>
									<span className='bg-oko-gradient bg-clip-text text-transparent font-medium leading-normal'>
										{isGenerating ? 'готовим отчёт…' : 'отчет за период'}
									</span>
								</button>
							</div>
						</div>
					</div>

					{/* Список новостей или скелетоны при загрузке */}
					{error && <p className='text-sm text-[#EF3124] mb-3'>{error}</p>}
					{isLoading ? (
						<NewsFeedSkeleton count={6} />
					) : !error && items.length === 0 ? (
						<p className='text-sm text-neutral-500'>
							За этот период новостей, связанных с компанией, нет. Попробуйте период 7 д.
						</p>
					) : (
						<div className='flex flex-col gap-3'>
							{items.map((item, index) => (
								<NewsFeedCard
									key={item.id}
									item={item}
									index={index}
									onDiscussWithAi={handleDiscussSingleNews}
								/>
							))}
						</div>
					)}
				</section>
			</div>
		</div>
	)
}

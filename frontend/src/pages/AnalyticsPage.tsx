import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type {
	FilterStatus,
	NewsSummaryResponse,
	TimePeriod,
} from '@/types/news'
import { mlContext } from '@/services/session'
import { apiErrorText, retryWhileNotReady } from '@/lib/apiError'
import { fetchNewsSummary } from '@/services/analyticsService'
import { revalidatePresentation } from '@/services/preparationService'
import { HighlightCard } from '@/components/analytics/HighlightCard'
import { cn } from '@/lib/utils'
import okoLogoAi from '@/assets/oko-logo-ai.svg'

const FILTER_TABS: { key: FilterStatus; label: string }[] = [
	{ key: 'all', label: 'все' },
	{ key: 'high_risk', label: 'риски' },
	{ key: 'opportunity', label: 'возможности' },
	{ key: 'unaccounted', label: 'не учтено' },
]

export const AnalyticsSummaryPage = () => {
	const [data, setData] = useState<NewsSummaryResponse | null>(null)
	const [activeFilter, setActiveFilter] = useState<FilterStatus>('all')
	const [error, setError] = useState<string | null>(null)
	const navigate = useNavigate()
	const [params] = useSearchParams()
	// период приходит из ленты: /analytics?period=7d
	const period = (params.get('period') as TimePeriod | null) ?? '7d'
	const requestId = params.get('requestId') ?? undefined

	useEffect(() => {
		const ctx = mlContext()
		if (!ctx) return
		let cancelled = false
		retryWhileNotReady(() => fetchNewsSummary(ctx, period, requestId)).then(summary => {
			if (cancelled) return
			setData(summary)
			setError(null)
			if (requestId) return
			void revalidatePresentation(ctx.companyId).then(async changed => {
				if (!changed || cancelled) return
				const updated = await fetchNewsSummary(ctx, period)
				if (!cancelled) setData(updated)
			}).catch(() => undefined)
		}).catch(e => {
			if (!cancelled) setError(apiErrorText(e, 'сводку'))
		})
		return () => { cancelled = true }
	}, [period, requestId])

	const filteredHighlights = useMemo(() => {
		if (!data) return []
		if (activeFilter === 'all') return data.highlights
		return data.highlights.filter(item => item.status === activeFilter)
	}, [data, activeFilter])

	if (error) return <p className='text-sm text-[#EF3124]'>{error}</p>
	if (!data)
		return <p className='text-sm text-neutral-500'>Загружаем сводку…</p>

	return (
		<div className='min-h-screen bg-[#F2F3F5]'>
			<div className='mx-auto flex flex-col gap-5 '>
				{/* Верхний блок: Аналитика компании */}
				<section className='summary-section flex flex-col gap-2'>
					<div className='flex items-center justify-between'>
						<h2 className='text-base font-semibold text-[#222224]'>
							Аналитика компании
						</h2>
						<span className='px-3 py-1 rounded-full bg-[#F2F3F5] text-[#222224] text-xs font-medium'>
							{data.calculatedAt}
						</span>
					</div>

					{/* Карточка профиля компании */}
					<div className='rounded-2xl border border-[#EFEFEF] bg-[#FBFBFB] p-4'>
						<div className='text-base font-medium flex flex-row justify-start text-[#222224] mb-3'>
							<span>{data.company.name}</span>
							{data.company.description && (
								<>
									<span className='mx-2 text-[#222224]'>•</span>
									<span>{data.company.description}</span>
								</>
							)}
						</div>
						<div className='flex flex-wrap gap-2'>
							{data.company.tags.map(tag => (
								<span
									key={tag}
									className='px-3 py-0.5 rounded-full bg-[#F2F3F5] text-[#222224] text-xs font-medium'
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
							<span className='text-lg font-semibold text-[#FF2626]'>
								{data.counters.highRisks}
							</span>
						</div>
						<div className='flex items-center justify-between px-4 py-2 rounded-2xl border border-[#EFEFEF] bg-[#FBFBFB]'>
							<span className='text-base font-medium text-[#222224]'>
								Возможности
							</span>
							<span className='text-lg font-semibold text-[#0ACB5B]'>
								{data.counters.opportunities}
							</span>
						</div>
						<div className='flex items-center justify-between px-4 py-2 rounded-2xl border border-[#EFEFEF] bg-[#FBFBFB]'>
							<span className='text-base font-medium text-[#222224]'>
								Всего
							</span>
							<span className='text-lg font-semibold text-neutral-500'>
								{data.counters.totalEvents}
							</span>
						</div>
					</div>
				</section>

				{/* Основной блок: Самое важное */}
				<section className='summary-section'>
					{/* Шапка с фильтрами и кнопкой "обсудить с ии" */}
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
								onClick={() => navigate('/ai')}
								className='ai-button'
							>
								<img
									src={okoLogoAi}
									alt=''
									className='w-3.5 h-3.5 object-contain shrink-0'
								/>
								<span className='bg-oko-gradient bg-clip-text text-transparent font-medium leading-normal'>
									обсудить с ии
								</span>
							</button>
						</div>
					</div>

					{/* Список карточек аналитики */}
					<div className='flex flex-col gap-4'>
						{filteredHighlights.map(item => (
							<HighlightCard key={item.id} item={item} />
						))}
					</div>
				</section>
			</div>
		</div>
	)
}

import { useEffect, useState, useMemo } from 'react'
import type { FilterStatus, NewsSummaryResponse } from '@/types/analytics'
import { fetchNewsSummary } from '@/services/analyticsService'
import { HighlightCard } from '@/components/analytics/HighlightCard'
import { cn } from '@/lib/utils'
import okoLogo from '@/assets/oko-logo.svg' // путь к твоей иконке ОКО

const FILTER_TABS: { key: FilterStatus; label: string }[] = [
	{ key: 'all', label: 'все' },
	{ key: 'high_risk', label: 'риски' },
	{ key: 'opportunity', label: 'возможности' },
	{ key: 'unaccounted', label: 'не учтено' },
]

export const AnalyticsSummaryPage = () => {
	const [data, setData] = useState<NewsSummaryResponse | null>(null)
	const [activeFilter, setActiveFilter] = useState<FilterStatus>('all')

	useEffect(() => {
		// При подключении стора сюда передается activeCompanyId
		fetchNewsSummary('SYNTH_U_100234', '24h').then(setData)
	}, [])

	const filteredHighlights = useMemo(() => {
		if (!data) return []
		if (activeFilter === 'all') return data.highlights
		return data.highlights.filter(item => item.status === activeFilter)
	}, [data, activeFilter])

	if (!data) return null

	return (
		<div className='min-h-screen bg-[#F2F3F5]'>
			<div className='mx-auto flex flex-col gap-5 '>
				{/* Верхний блок: Аналитика компании */}
				<section className='summary-section flex flex-col gap-2'>
					<div className='flex items-center justify-between'>
						<h1 className='text-base font-semibold text-[#222224]'>
							Аналитика компании
						</h1>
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
							<h2 className='text-lg font-semibold text-[#222224] mr-2'>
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

						<button
							type='button'
							onClick={() => {
								// Роутинг в /ai или вызов POST /api/ai/chat
							}}
							className='inline-flex items-center gap-1.5 px-3 py-0.5 rounded-xl bg-[#FFFFFF] border border-[#EF3124] text-[#EF3124] text-base font-medium transition-all duration-200 hover:bg-[#EF3124]/10 hover:shadow-[0_0_20px_0_rgba(239,49,36,0.25)] cursor-pointer'
						>
							<img
								src={okoLogo}
								alt=''
								className='w-3.5 h-3.5 object-contain'
							/>
							<span>обсудить с ии</span>
						</button>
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

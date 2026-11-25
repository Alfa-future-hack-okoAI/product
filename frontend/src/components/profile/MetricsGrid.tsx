import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
	TrendingUp,
	PieChart,
	CreditCard,
	Box,
	ChevronDown,
} from 'feather-icons-react'
import type { CompanyMetrics } from '@/types/profile'
import { cn } from '@/lib/utils'
import { InfoTooltip } from './InfoTooltip'
import { MetricPill } from './MetricPill'
import {
	metricContainerVariants,
	metricItemVariants,
	formatCurrency,
} from './metricUtils'
import { ExtraMetricsSection } from './ExtraMetricsSection'

interface MetricsGridProps {
	metrics: CompanyMetrics
	vulnerabilities: string[]
}

type HeadcountCategory =
	| 'Микробизнес'
	| 'Малый бизнес'
	| 'Средний бизнес'
	| 'Крупный бизнес'
	| '---'

const BUSINESS_MODEL_LABELS: Record<string, string> = {
	b2b: 'бизнес — бизнесу',
	b2c: 'бизнес — клиенту',
	b2g: 'бизнес — гос-ву',
	b2b2c: 'бизнес — бизнесу — клиенту',
}

const TAX_REGIME_SHORT: Record<string, { short: string; desc: string }> = {
	osno: { short: 'ОСНО', desc: 'общая система' },
	usn: { short: 'УСН', desc: 'упрощенная система' },
	esxh: { short: 'ЕСХН', desc: 'сельхозналог' },
	psn: { short: 'ПСН', desc: 'патентная система' },
	npd: { short: 'НПД', desc: 'налог на проф. доход' },
	ausn: { short: 'АУСН', desc: 'автоматизированная УСН' },
}

const parseHeadcount = (value?: string | number | null) => {
	if (value === null || value === undefined || value === '---') {
		return { count: null, sign: '', isMore: false }
	}

	if (typeof value === 'number') {
		return { count: value, sign: '', isMore: false }
	}

	const str = value.toLowerCase().trim()
	const numbers = str.match(/\d+/g)
	const count = numbers ? Number(numbers[0]) : null

	if (str.includes('менее') || str.includes('до ')) {
		return { count, sign: '<', isMore: false }
	}
	if (
		str.includes('более') ||
		str.includes('свыше') ||
		str.includes('больше')
	) {
		return { count, sign: '>', isMore: true }
	}

	return { count, sign: '', isMore: false }
}

const getBusinessModelDescription = (code?: string | null): string => {
	if (!code || code === '---') return 'не указана'
	const normalized = String(code).trim().toLowerCase()
	return BUSINESS_MODEL_LABELS[normalized] ?? '---'
}

const getTaxRegimeDisplay = (code?: string | null) => {
	if (!code || code === '---') {
		return { short: '---', desc: 'режим не указан' }
	}
	const key = String(code).trim().toLowerCase()
	return (
		TAX_REGIME_SHORT[key] ?? { short: String(code), desc: 'налоговый режим' }
	)
}

const formatHeadcount = (value?: string | number | null): string => {
	if (value === null || value === undefined || value === '---') return '---'
	const { count, sign } = parseHeadcount(value)
	if (count === null) return '---'
	return sign ? `${sign}${count}` : String(count)
}

const getHeadcountCategory = (
	value?: string | number | null,
): HeadcountCategory => {
	const { count, isMore } = parseHeadcount(value)
	if (count === null) return '---'

	const effective = isMore ? count + 1 : count

	if (effective <= 15) return 'Микробизнес'
	if (effective <= 100) return 'Малый бизнес'
	if (effective <= 250) return 'Средний бизнес'
	return 'Крупный бизнес'
}

export const MetricsGrid = ({ metrics, vulnerabilities }: MetricsGridProps) => {
	const [showExtraMetrics, setShowExtraMetrics] = useState(false)
	const taxDisplay = getTaxRegimeDisplay(metrics.taxRegimeCode)

	return (
		<div className='flex flex-col gap-3'>
			{/* 1. Верхний ряд карточек: Сектор, Модель, Масштаб, Налоги */}
			<motion.div
				variants={metricContainerVariants}
				initial='hidden'
				whileInView='visible'
				viewport={{ once: true, amount: 0.15 }}
				className='grid grid-cols-1 md:grid-cols-12 gap-3'
			>
				<motion.div
					variants={metricItemVariants}
					className='profile-card md:col-span-5'
				>
					<div className='flex items-center gap-2 mb-3'>
						<span className='text-lg font-semibold'>Сектор экономики</span>
						<InfoTooltip text='Основное направление деятельности (выделено цветом) и дополнительные сектора по кодам ОКВЭД' />
					</div>
					<div className='flex flex-wrap gap-1.5'>
						{metrics.okvedNames.slice(0, 3).map((okved, idx) => {
							const isMain =
								idx === 0 &&
								metrics.mainOkvedName &&
								okved === metrics.mainOkvedName

							return (
								<span
									key={`${okved}_${idx}`}
									title={okved}
									className={cn(
										'tag-neutral truncate min-w-0 max-w-full lowercase',
										isMain &&
											'text-neutral-600 border border-[#C1C1C1] font-medium',
									)}
								>
									{okved}
								</span>
							)
						})}
					</div>
				</motion.div>

				<motion.div
					variants={metricItemVariants}
					className='profile-card md:col-span-2'
				>
					<div className='flex items-center gap-1.5'>
						<span className='text-lg font-semibold'>Модель</span>
						<InfoTooltip text='Основной сегмент контрагентов и покупателей бизнеса' />
					</div>
					<div className='text-center my-auto'>
						<div className='text-3xl font-semibold text-neutral-500 leading-tight'>
							{metrics.businessModel}
						</div>
						<div className='text-[11px] text-neutral-500 leading-tight'>
							{getBusinessModelDescription(metrics.businessModel)}
						</div>
					</div>
				</motion.div>

				<motion.div
					variants={metricItemVariants}
					className='profile-card md:col-span-2'
				>
					<div className='flex items-center gap-1.5'>
						<span className='text-lg font-semibold'>Масштаб</span>
						<InfoTooltip text='Численность сотрудников и категория предприятия' />
					</div>
					<div className='text-center my-auto'>
						<div className='text-3xl font-semibold text-neutral-500 leading-tight whitespace-nowrap lowercase'>
							{formatHeadcount(metrics.headcount)}
						</div>
						<div className='text-[11px] text-neutral-500 leading-tight lowercase'>
							{getHeadcountCategory(metrics.headcount)}
						</div>
					</div>
				</motion.div>

				<motion.div
					variants={metricItemVariants}
					className='profile-card md:col-span-3'
				>
					<div className='flex items-center gap-1.5'>
						<span className='text-lg font-semibold'>Налоги</span>
						<InfoTooltip text='Применяемая система налогообложения компании' />
					</div>
					<div className='text-center my-auto'>
						<div className='text-3xl font-semibold text-neutral-500 leading-tight'>
							<span>{taxDisplay.short}</span>
						</div>
						<div className='text-[11px] text-neutral-500 leading-tight lowercase'>
							{taxDisplay.desc}
						</div>
					</div>
				</motion.div>
			</motion.div>

			{/* 2. Базовые парные метрики */}
			<motion.div
				variants={metricContainerVariants}
				initial='hidden'
				whileInView='visible'
				viewport={{ once: true, amount: 0.15 }}
				className='grid grid-cols-1 md:grid-cols-12 gap-3'
			>
				<MetricPill
					title='Сезонность'
					className='md:col-span-6 '
					tooltip='Характер распределения спроса на продукцию в течение года'
					value={metrics.seasonality}
					valueClassName='metric-value'
				/>
				<MetricPill
					title='Канал продаж'
					className='md:col-span-6'
					tooltip='Преобладающий канал привлечения контрактов и выручки'
					value={metrics.salesChannel}
					valueClassName='metric-value'
				/>
				<MetricPill
					icon={<PieChart className='w-4 h-4' />}
					title='Чистая прибыль/убыток'
					className='md:col-span-7'
					tooltip='Итоговый финансовый результат после уплаты налогов и обязательств'
					value={formatCurrency(metrics.netProfit)}
					valueClassName='text-lg metric-value tabular-nums'
				/>
				<MetricPill
					icon={<TrendingUp className='w-4 h-4' />}
					title='Выручка'
					className='md:col-span-5'
					tooltip='Годовой объем выручки по данным отчетности.'
					value={formatCurrency(metrics.revenue)}
					valueClassName='metric-value'
				/>
				<MetricPill
					icon={<CreditCard className='w-4 h-4' />}
					title='Операционные расходы'
					className='md:col-span-7'
					tooltip='Затраты на ведение текущей операционной деятельности (OPEX).'
					value={formatCurrency(metrics.operatingExpenses)}
					valueClassName='text-lg metric-value tabular-nums'
				/>
				<MetricPill
					icon={<Box className='w-4 h-4' />}
					title='Себестоимость'
					className='md:col-span-5'
					tooltip='Прямые затраты на закупку или производство реализуемых товаров'
					value={formatCurrency(metrics.costOfSales)}
					valueClassName='text-lg metric-value tabular-nums'
				/>
			</motion.div>

			{/* 3. Раскрывающийся блок дополнительных метрик */}
			<AnimatePresence initial={false}>
				{showExtraMetrics && (
					<motion.div
						key='extra-metrics'
						initial={{ height: 0, opacity: 0 }}
						animate={{
							height: 'auto',
							opacity: 1,
							transitionEnd: { overflow: 'visible' },
						}}
						exit={{ height: 0, opacity: 0, overflow: 'hidden' }}
						transition={{ duration: 0.35, ease: [0.04, 0.62, 0.23, 0.98] }}
					>
						<ExtraMetricsSection
							metrics={metrics}
							vulnerabilities={vulnerabilities}
						/>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Кнопка раскрытия/скрытия */}
			<div>
				<button
					type='button'
					onClick={() => setShowExtraMetrics(prev => !prev)}
					className='inline-flex items-center gap-1.5 text-lg font-medium text-neutral-500 hover:text-[#222224] transition-colors cursor-pointer select-none'
				>
					<span>
						{showExtraMetrics
							? 'Скрыть дополнительные метрики'
							: 'Показать дополнительные метрики'}
					</span>
					<motion.span
						animate={{ rotate: showExtraMetrics ? 180 : 0 }}
						transition={{ duration: 0.25 }}
						className='inline-flex items-center'
					>
						<ChevronDown className='w-5 h-5' />
					</motion.span>
				</button>
			</div>
		</div>
	)
}

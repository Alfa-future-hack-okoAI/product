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

export const MetricsGrid = ({ metrics, vulnerabilities }: MetricsGridProps) => {
	const [showExtraMetrics, setShowExtraMetrics] = useState(false)

	return (
		<div className='flex flex-col gap-4'>
			{/* 1. Верхний ряд карточек: Сектор, Модель, Масштаб, География */}
			<motion.div
				variants={metricContainerVariants}
				initial='hidden'
				whileInView='visible'
				viewport={{ once: true, amount: 0.15 }}
				className='grid grid-cols-1 md:grid-cols-12 gap-4'
			>
				<motion.div
					variants={metricItemVariants}
					className='profile-card md:col-span-5'
				>
					<div className='flex items-center gap-2 mb-3'>
						<span className='text-[17px] font-semibold text-[#222224]'>
							Сектор экономики
						</span>
						<InfoTooltip text='Основные и дополнительные направления деятельности по кодам ОКВЭД компании.' />
					</div>
					<div className='flex flex-wrap gap-1.5'>
						{metrics.okvedNames.map(okved => (
							<span key={okved} className='tag-neutral'>
								{okved}
							</span>
						))}
					</div>
				</motion.div>

				<motion.div
					variants={metricItemVariants}
					className='profile-card md:col-span-2'
				>
					<div className='flex items-center gap-1.5 mb-2'>
						<span className='text-[17px] font-semibold text-[#222224]'>
							Модель
						</span>
						<InfoTooltip text='Основной сегмент контрагентов и покупателей бизнеса.' />
					</div>
					<div className='text-center my-auto'>
						<div className='text-3xl font-semibold text-neutral-600 leading-tight'>
							{metrics.businessModel}
						</div>
						<div className='text-[11px] text-neutral-400 leading-tight'>
							{metrics.businessModelDescription}
						</div>
					</div>
				</motion.div>

				<motion.div
					variants={metricItemVariants}
					className='profile-card md:col-span-2'
				>
					<div className='flex items-center gap-1.5 mb-2'>
						<span className='text-[17px] font-semibold text-[#222224]'>
							Масштаб
						</span>
						<InfoTooltip text='Численность сотрудников и категория предприятия.' />
					</div>
					<div className='text-center my-auto'>
						<div className='text-3xl font-semibold text-neutral-600 leading-tight whitespace-nowrap'>
							{metrics.headcount}
						</div>
						<div className='text-[11px] text-neutral-400 leading-tight'>
							{metrics.headcountCategory}
						</div>
					</div>
				</motion.div>

				<motion.div
					variants={metricItemVariants}
					className='profile-card md:col-span-3'
				>
					<div className='flex items-center gap-1.5 mb-2'>
						<span className='text-[17px] font-semibold text-[#222224]'>
							География
						</span>
						<InfoTooltip text='Географический охват присутствия и сбыта компании.' />
					</div>
					<div className='text-center my-auto'>
						<div className='text-2xl font-semibold text-neutral-600 leading-tight'>
							{metrics.geography}
						</div>
						<div className='text-[11px] text-neutral-400 leading-tight'>
							{metrics.geographyDescription}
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
				className='grid grid-cols-1 md:grid-cols-2 gap-3.5'
			>
				<MetricPill
					title='Сезонность'
					tooltip='Характер распределения спроса на продукцию в течение года.'
					value={metrics.seasonality}
					valueClassName='text-[17px] font-medium text-neutral-500'
				/>
				<MetricPill
					title='Основной канал продаж'
					tooltip='Преобладающий канал привлечения контрактов и выручки.'
					value={metrics.salesChannel}
					valueClassName='text-[17px] font-medium text-neutral-500'
				/>
				{metrics.revenue !== null && (
					<MetricPill
						icon={<TrendingUp className='w-4 h-4 text-[#222224]' />}
						title='Выручка'
						tooltip='Годовой объем выручки по данным отчетности.'
						value={formatCurrency(metrics.revenue)}
						valueClassName='text-lg font-medium text-neutral-600 tabular-nums'
					/>
				)}
				{metrics.netProfit !== null && (
					<MetricPill
						icon={<PieChart className='w-4 h-4 text-[#222224]' />}
						title='Чистая прибыль/убыток'
						tooltip='Итоговый финансовый результат после уплаты налогов и обязательств.'
						value={formatCurrency(metrics.netProfit)}
						valueClassName='text-lg font-medium text-neutral-600 tabular-nums'
					/>
				)}
				{metrics.operatingExpenses !== null && (
					<MetricPill
						icon={<CreditCard className='w-4 h-4 text-[#222224]' />}
						title='Операционные расходы'
						tooltip='Затраты на ведение текущей операционной деятельности (OPEX).'
						value={formatCurrency(metrics.operatingExpenses)}
						valueClassName='text-lg font-medium text-neutral-600 tabular-nums'
					/>
				)}
				{metrics.costOfSales !== null && (
					<MetricPill
						icon={<Box className='w-4 h-4 text-[#222224]' />}
						title='Себестоимость'
						tooltip='Прямые затраты на закупку или производство реализуемых товаров.'
						value={formatCurrency(metrics.costOfSales)}
						valueClassName='text-lg font-medium text-neutral-600 tabular-nums'
					/>
				)}
			</motion.div>

			{/* 3. Раскрывающийся блок дополнительных метрик */}
			<AnimatePresence initial={false}>
				{showExtraMetrics && (
					<motion.div
						key='extra-metrics'
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.35, ease: [0.04, 0.62, 0.23, 0.98] }}
						className='overflow-hidden'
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
							? 'скрыть дополнительные метрики'
							: 'показать дополнительные метрики'}
					</span>
					<motion.span
						animate={{ rotate: showExtraMetrics ? 180 : 0 }}
						transition={{ duration: 0.25 }}
						className='inline-flex items-center pt-0.5'
					>
						<ChevronDown className='w-5 h-5' />
					</motion.span>
				</button>
			</div>
		</div>
	)
}

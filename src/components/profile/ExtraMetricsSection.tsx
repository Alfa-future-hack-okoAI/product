import { motion } from 'framer-motion'
import {
	Percent,
	Box,
	RefreshCw,
	Anchor,
	PieChart,
	UserPlus,
	Target,
	ShieldOff,
} from 'feather-icons-react'
import type { CompanyMetrics } from '@/types/profile'
import { MetricPill } from './MetricPill'
import {
	metricContainerVariants,
	formatCurrency,
	formatValue,
} from './metricUtils'

interface ExtraMetricsSectionProps {
	metrics: CompanyMetrics
	vulnerabilities: string[]
}

export const ExtraMetricsSection = ({
	metrics,
	vulnerabilities,
}: ExtraMetricsSectionProps) => {
	return (
		<motion.div
			variants={metricContainerVariants}
			initial='hidden'
			whileInView='visible'
			viewport={{ once: false, amount: 0.1 }}
			className='flex flex-col gap-3.5 pt-1'
		>
			{/* Ряд 1: Рентабельность и LTV */}
			<div className='grid grid-cols-1 md:grid-cols-2 gap-3.5'>
				{metrics.netProfitMargin !== null && (
					<MetricPill
						icon={<Percent className='w-4 h-4 text-[#222224]' />}
						title='Рентабельность по чистой прибыли'
						tooltip='Отношение чистой прибыли к выручке (Net Profit Margin).'
						value={formatValue(metrics.netProfitMargin, '%')}
					/>
				)}
				{metrics.ltv !== null && (
					<MetricPill
						icon={<Box className='w-4 h-4 text-[#222224]' />}
						title='LTV'
						tooltip='Пожизненная ценность клиента (Lifetime Value).'
						value={formatCurrency(metrics.ltv)}
					/>
				)}
			</div>

			{/* Ряд 2: Операционный денежный поток и Коэф. текущей ликвидности */}
			<div className='grid grid-cols-1 md:grid-cols-2 gap-3.5'>
				{metrics.operatingCashFlow !== null && (
					<MetricPill
						icon={<RefreshCw className='w-4 h-4 text-[#222224]' />}
						title='Операционный денежный поток'
						tooltip='Объем денежных средств от основной деятельности (Operating Cash Flow).'
						value={formatCurrency(metrics.operatingCashFlow)}
					/>
				)}
				{metrics.currentLiquidityRatio !== null && (
					<MetricPill
						icon={<Anchor className='w-4 h-4 text-[#222224]' />}
						title='Коэф. текущей ликвидности'
						tooltip='Способность компании погашать краткосрочные обязательства оборотными активами.'
						value={formatValue(metrics.currentLiquidityRatio)}
					/>
				)}
			</div>

			{/* Ряд 3: Доля ФОТ, CAC, Цель */}
			<div className='grid grid-cols-1 md:grid-cols-12 gap-3.5'>
				{metrics.payrollShare !== null && (
					<MetricPill
						className='md:col-span-3'
						icon={<PieChart className='w-4 h-4 text-[#222224]' />}
						title='Доля ФОТ'
						tooltip='Доля фонда оплаты труда в структуре расходов компании.'
						value={formatValue(metrics.payrollShare, '%')}
					/>
				)}
				{metrics.cac !== null && (
					<MetricPill
						className='md:col-span-3'
						icon={<UserPlus className='w-4 h-4 text-[#222224]' />}
						title='CAC'
						tooltip='Стоимость привлечения одного нового клиента (Customer Acquisition Cost).'
						value={formatCurrency(metrics.cac)}
					/>
				)}
				<MetricPill
					className='md:col-span-6'
					icon={<Target className='w-4 h-4 text-[#222224]' />}
					title='Цель'
					tooltip='Текущий стратегический фокус компании, учитываемый ИИ при формировании советов.'
					value={<span className='tag-goal'>{metrics.goal}</span>}
					valueClassName=''
				/>
			</div>

			{/* Ряд 4: Зависимости/уязвимости */}
			<MetricPill
				icon={<ShieldOff className='w-4 h-4 text-[#222224]' />}
				title='Зависимости/уязвимости'
				tooltip='Выявленные факторы концентрации риска в профиле бизнеса.'
				value={
					<div className='flex flex-wrap items-center gap-2'>
						{vulnerabilities.map(vuln => (
							<span key={vuln} className='tag-vulnerability'>
								{vuln}
							</span>
						))}
					</div>
				}
				valueClassName=''
			/>
		</motion.div>
	)
}

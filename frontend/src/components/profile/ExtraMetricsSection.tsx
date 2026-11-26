import { motion } from 'framer-motion'
import {
	Percent,
	Clock,
	RefreshCw,
	Anchor,
	PieChart,
	UserPlus,
	Target,
	ShieldOff,
	Briefcase,
	Activity,
	Users,
	ArrowDownLeft,
	Globe,
} from 'feather-icons-react'
import type { CompanyMetrics } from '@/types/profile'
import { MetricPill } from './MetricPill'
import {
	metricContainerVariants,
	formatCurrency,
} from './metricUtils'

interface ExtraMetricsSectionProps {
	metrics: CompanyMetrics
	vulnerabilities: string[]
}

// убираем слово "собственность" из значения ОКФС, чтобы не дублировать заголовок
const formatOkfsName = (raw?: string | null): string => {
	if (!raw || raw === '---') return '---'
	const cleaned = raw
		.replace(/(^|\s)собственность(?=\s|$|[.,;])/gi, ' ')
		.replace(/\s{2,}/g, ' ')
		.trim()
	if (!cleaned) return raw
	const value = cleaned === cleaned.toUpperCase() ? cleaned.toLowerCase() : cleaned
	return value.charAt(0).toUpperCase() + value.slice(1)
}

export const ExtraMetricsSection = ({
	metrics,
	vulnerabilities,
}: ExtraMetricsSectionProps) => {
	const s = metrics.syntheticExtra

	return (
		<motion.div
			variants={metricContainerVariants}
			initial='hidden'
			whileInView='visible'
			viewport={{ once: false, amount: 0.1 }}
			className='flex flex-col'
		>
			<div className='grid grid-cols-1 md:grid-cols-12 overflow-visible gap-3'>
				{metrics.isSynthetic ? (
					/* ======== ВАРИАНТ 1: Метрики компании без ИНН (из синт. данных) ======== */
					<>
						<MetricPill
							icon={<Briefcase className='w-4 h-4 text-[#222224]' />}
							title='Форма собственности'
							className='md:col-span-6'
							tooltip='Организационно-правовая форма собственности по данным ОКФС'
							value={formatOkfsName(s.okfsName)}
							valueClassName='font-medium text-neutral-500'
						/>
						<MetricPill
							icon={<Activity className='w-4 h-4 text-[#222224]' />}
							title='Динамика'
							className='md:col-span-6'
							tooltip='Оценка стадии развития компании'
							value={s.ecoMarkLabel}
							valueClassName='metric-value'
						/>
						<MetricPill
							icon={<RefreshCw className='w-4 h-4 text-[#222224]' />}
							title={
								<>
									<span className='md:hidden'>Выручка ГК</span>
									<span className='hidden md:inline'>
										Выручка группы компаний
									</span>
								</>
							}
							className='md:col-span-7'
							tooltip='Совокупная выручка связанной группы компаний из ML-контекста'
							value={formatCurrency(s.groupRevenue)}
							valueClassName='text-lg metric-value tabular-nums'
						/>
						<MetricPill
							icon={<ArrowDownLeft className='w-4 h-4 text-[#222224]' />}
							title='Входящие платежи'
							className='md:col-span-5'
							tooltip={`Сумма входящих платежей (${s.incomingPaymentsCount})`}
							value={formatCurrency(s.incomingPaymentsAmount)}
							valueClassName='text-lg metric-value tabular-nums'
						/>
						<MetricPill
							className='md:col-span-4'
							icon={<Users className='w-4 h-4 text-[#222224]' />}
							title='Контрагенты'
							tooltip='Общее количество связанных контрагентов в выборке'
							value={s.counterpartiesTotal}
						/>
						<MetricPill
							className='md:col-span-8'
							icon={<Globe className='w-4 h-4 text-[#222224]' />}
							title='Статус ВЭД'
							tooltip='Участие компании во внешнеэкономической деятельности (ФТС)'
							value={s.vedStatus}
						/>
					</>
				) : (
					/* ======== ВАРИАНТ 2: Старый вариант метрик для компаний с ИНН ======== */
					<>
						<MetricPill
							icon={<Percent className='w-4 h-4 text-[#222224]' />}
							title='Рентабельность по чистой прибыли'
							className='md:col-span-7'
							tooltip='Отношение чистой прибыли к выручке (Net Profit Margin)'
							value={
								metrics.netProfitMargin !== null
									? `${metrics.netProfitMargin}%`
									: '---'
							}
						/>
						<MetricPill
							icon={<Clock className='w-4 h-4 text-[#222224]' />}
							title='LTV'
							className='md:col-span-5'
							tooltip='Пожизненная ценность клиента (Lifetime Value)'
							value={formatCurrency(metrics.ltv)}
						/>
						<MetricPill
							icon={<RefreshCw className='w-4 h-4 text-[#222224]' />}
							title='Операционный денежный поток'
							className='md:col-span-7'
							tooltip='Объем денежных средств от основной деятельности (Operating Cash Flow)'
							value={formatCurrency(metrics.operatingCashFlow)}
						/>
						<MetricPill
							icon={<Anchor className='w-4 h-4 text-[#222224]' />}
							title='Коэф. текущей ликвидности'
							className='md:col-span-5'
							tooltip='Способность компании погашать краткосрочные обязательства оборотными активами'
							value={metrics.currentLiquidityRatio ?? '---'}
						/>
						<MetricPill
							className='md:col-span-3'
							icon={<PieChart className='w-4 h-4 text-[#222224]' />}
							title='ФОТ'
							tooltip='Доля фонда оплаты труда в структуре расходов компании'
							value={
								metrics.payrollShare !== null &&
								metrics.payrollShare !== undefined
									? `${Number((Number(metrics.payrollShare) * 100).toFixed(1))
											.toString()
											.replace('.0', '')}%`
									: '---'
							}
						/>
						<MetricPill
							className='md:col-span-3'
							icon={<UserPlus className='w-4 h-4 text-[#222224]' />}
							title='CAC'
							tooltip='Стоимость привлечения одного нового клиента (Customer Acquisition Cost)'
							value={formatCurrency(metrics.cac)}
						/>
						{/*Цель и Зависимости/уязвимости */}
						<MetricPill
							className='md:col-span-6'
							icon={<Target className='w-4 h-4 text-[#222224]' />}
							title='Цель'
							tooltip='Текущий стратегический фокус компании, учитываемый ИИ при формировании советов'
							value={<span className='tag-goal'>{metrics.goal}</span>}
							valueClassName=''
						/>
						<MetricPill
							icon={<ShieldOff className='w-4 h-4 text-[#222224]' />}
							title='Зависимости/уязвимости'
							className='md:col-span-12'
							tooltip='Выявленные факторы концентрации риска в профиле бизнеса'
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
					</>
				)}
			</div>
		</motion.div>
	)
}

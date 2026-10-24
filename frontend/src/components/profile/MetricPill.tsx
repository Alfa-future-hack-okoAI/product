import type { ReactNode } from 'react'
import { motion, type Variants } from 'framer-motion'
import { InfoTooltip } from './InfoTooltip'
import { cn } from '@/lib/utils'

export const metricContainerVariants: Variants = {
	hidden: { opacity: 0 },
	visible: {
		opacity: 1,
		transition: { staggerChildren: 0.06 },
	},
}

export const metricItemVariants: Variants = {
	hidden: { opacity: 0, y: 14 },
	visible: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
	},
}

export const formatCurrency = (val: number | null) =>
	val === null ? 'нет данных' : `${val.toLocaleString('ru-RU')} ₽`

// Проценты и коэффициенты: null — показателя нет в данных
export const formatValue = (val: number | null, suffix = '') =>
	val === null ? 'нет данных' : `${val}${suffix}`

interface MetricPillProps {
	icon?: ReactNode
	title: string
	tooltip: string
	value: ReactNode
	className?: string
	valueClassName?: string
}

export const MetricPill = ({
	icon,
	title,
	tooltip,
	value,
	className,
	valueClassName = 'text-lg font-medium text-[#222224] tabular-nums',
}: MetricPillProps) => (
	<motion.div
		variants={metricItemVariants}
		className={cn('metric-pill-card', className)}
	>
		<div className='flex items-center gap-2'>
			{icon}
			<span className='text-[17px] font-semibold text-[#222224]'>{title}</span>
			<InfoTooltip text={tooltip} />
		</div>
		<div className={valueClassName}>{value}</div>
	</motion.div>
)

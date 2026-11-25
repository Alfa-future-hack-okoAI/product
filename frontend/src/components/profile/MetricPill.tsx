import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { metricItemVariants } from './metricUtils'
import { InfoTooltip } from './InfoTooltip'
import { cn } from '@/lib/utils'

interface MetricPillProps {
	icon?: ReactNode
	title: ReactNode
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
	valueClassName = 'text-lg font-medium text-[#6C6C6C] tabular-nums lowercase',
}: MetricPillProps) => (
	<motion.div
		variants={metricItemVariants}
		className={cn('metric-pill-card', className)}
	>
		<div className='flex items-center gap-2'>
			{icon}
			<span className='text-lg font-semibold text-[#222224]'>{title}</span>
			<InfoTooltip text={tooltip} />
		</div>
		<div className={valueClassName}>{value}</div>
	</motion.div>
)

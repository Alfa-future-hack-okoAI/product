import type { Variants } from 'framer-motion'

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

export const formatCurrency = (val?: number | string | null): string => {
	if (val === undefined || val === null || val === '' || val === '---') {
		return '---'
	}
	const num = typeof val === 'string' ? parseFloat(val) : val
	if (isNaN(num)) {
		return '---'
	}
	return `${num.toLocaleString('ru-RU')} ₽`
}

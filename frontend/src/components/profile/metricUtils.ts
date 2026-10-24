// Анимации и форматирование метрик профиля. Отдельно от MetricPill.tsx:
// файл с компонентом должен экспортировать только компоненты, иначе
// перестаёт работать горячая перезагрузка (правило react-refresh).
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

export const formatCurrency = (val: number | null) =>
	val === null ? 'нет данных' : `${val.toLocaleString('ru-RU')} ₽`

// Проценты и коэффициенты: null — показателя нет в данных
export const formatValue = (val: number | null, suffix = '') =>
	val === null ? 'нет данных' : `${val}${suffix}`

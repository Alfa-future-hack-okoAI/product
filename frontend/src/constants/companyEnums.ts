// Человекочитаемые названия для Enum с бэкенда
export const SALES_CHANNEL_TO_LABEL: Record<string, string> = {
	direct_sales: 'Прямые продажи',
	online_sales: 'Онлайн-продажи',
	marketplace: 'Маркетплейсы',
	partner_sales: 'Партнёрские продажи',
	social_networks_and_messengers: 'Соцсети и мессенджеры',
}

export const LABEL_TO_SALES_CHANNEL: Record<string, string> = {
	'Прямые продажи': 'direct_sales',
	'Онлайн-продажи': 'online_sales',
	'Маркетплейсы': 'marketplace',
	'Партнёрские продажи': 'partner_sales',
	'Соцсети и мессенджеры': 'social_networks_and_messengers',
}

export const SEASONALITY_TO_LABEL: Record<string, string> = {
	Steady_Year: 'Равномерный спрос весь год',
	'Summer/Spring_Peak': 'Пик летом/весной',
	'Winter/Autumn_Peak': 'Пик осенью/зимой/к Новому году',
}

export const LABEL_TO_SEASONALITY: Record<string, string> = {
	'Равномерный спрос весь год': 'Steady_Year',
	'Пик летом/весной': 'Summer/Spring_Peak',
	'Пик осенью/зимой/к Новому году': 'Winter/Autumn_Peak',
}

export const TAX_REGIME_TO_LABEL: Record<string, string> = {
	OSNO: 'ОСНО (Общая система налогообложения)',
	USN: 'УСН',
	ESXH: 'ЕСХН',
	PSN: 'ПСН (Патентная система)',
	NPD: 'НПД',
	AUSN: 'АУСН (Автоматизированная УСН)',
}

export const LABEL_TO_TAX_REGIME: Record<string, string> = {
	'ОСНО (Общая система налогообложения)': 'OSNO',
	'УСН «Доходы» (6%)': 'USN',
	'УСН «Доходы минус расходы» (15%)': 'USN',
	'АУСН (Автоматизированная УСН)': 'AUSN',
	'ПСН (Патентная система)': 'PSN',
	'ЕСХН (Единый сельскохозяйственный налог)': 'ESXH',
	'НПД (Налог на проф. доход)': 'NPD',
}

export const VULNERABILITY_TO_LABEL: Record<string, string> = {
	Import_Exchange_Rate: 'Зависимость от импорта/курса валют',
	High_Reliance_Loans_Leasing: 'Высокая доля кредитов/лизинга',
}

export const LABEL_TO_VULNERABILITY: Record<string, string> = {
	'Зависимость от импорта/курса валют': 'Import_Exchange_Rate',
	'Высокая доля кредитов/лизинга': 'High_Reliance_Loans_Leasing',
}

export const CEO_GOAL_TO_LABEL: Record<string, string> = {
	Aggressive_Growth_Scaling: 'Агрессивный рост и масштабирование',
	Maintaining_Market_Position_Cost_Optimization:
		'Удержание позиций и оптимизация расходов',
	Achieving_Profitability_Resolving_Cash_FLOW_ISSUES:
		'Выход из убытков / решение проблем с кассой',
	Achieving_Profitability_Resolving_Cash_Flow_Issues:
		'Выход из убытков / решение проблем с кассой',
}

export const LABEL_TO_CEO_GOAL: Record<string, string> = {
	'Агрессивный рост и масштабирование': 'Aggressive_Growth_Scaling',
	'Удержание позиций и оптимизация расходов':
		'Maintaining_Market_Position_Cost_Optimization',
	'Выход из убытков / решение проблем с кассой':
		'Achieving_Profitability_Resolving_Cash_Flow_Issues',
}

// Универсальный хелпер: любое пустое значение превращает в '---'
export const orDash = (val?: string | number | null): string => {
	if (val === undefined || val === null) return '---'
	const s = String(val).trim()
	return s === '' ? '---' : s
}

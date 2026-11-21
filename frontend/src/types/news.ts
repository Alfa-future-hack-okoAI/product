export type FilterStatus = 'all' | ImpactStatus
export type ImpactStatus =
	| 'high_risk'
	| 'opportunity'
	| 'unaccounted'
	| 'not_analyzed'
export type TimePeriod = '24h' | '3d' | '7d'
export type FeedItemType = 'news' | 'alfa_analytics'

// Источник утверждения карточки: дословный фрагмент новости, отчёта Альфа-Банка
// (страница и строки) или признака компании
export interface CardCitation {
	id: string
	title: string
	url: string | null
	quote: string
	page?: number | null
	lines?: [number, number] | null
	publishedAt?: string | null
	isBankAnalytics: boolean
	kind: 'news' | 'alfa' | 'company' | 'user' | string
}

export interface CardClaim {
	text: string
	kind: 'fact' | 'bank' | 'ai' | 'hypothesis'
}

export interface HighlightDetails {
	whatHappenedFull: string
	whyImportant: string
	consequences: string
	recommendedActions: string[]
	bankAssessment: {
		opinion: string
		referenceDocument?: string
	}
	reasoningBasis: {
		companyFeatures: string[]
		sourceCitations: string[]
		hypotheses?: string[] // Текстовые пункты для блока "гипотезы, не подтверждённые источником"
	}
	citations?: CardCitation[]
}

export interface HighlightItem {
	id: string
	revision?: number
	contextVersion?: string
	relatedFeedItemId: string
	status: ImpactStatus
	publishedAt: string
	whatHappened: string
	summary: string
	affectedAreas: string[]
	details?: HighlightDetails
	generatedBy?: 'llm' | 'rules' // rules — модель была недоступна, карточка собрана правилами
	// карточка глазами роли читателя: что событие значит для неё и её действия;
	// null — ML ещё не подготовил (появится при следующей загрузке)
	roleView?: {
		role: string
		title: string // «Финансовый директор»
		forYou: CardClaim[]
		actions: CardClaim[]
	} | null
	// полная карточка ML: утверждения по блокам с типом (факт / банк / вывод / гипотеза)
	card?: {
		what_happened: CardClaim[]
		why_important: CardClaim[]
		consequences: CardClaim[]
		actions: CardClaim[]
	}
	disclaimer?: string
}

export interface NewsSummaryResponse {
	calculatedAt: string
	company: {
		name: string
		description?: string
		tags: string[]
	}
	counters: {
		highRisks: number
		opportunities: number
		totalEvents: number
	}
	highlights: HighlightItem[]
}

export interface NewsFeedItem {
	id: string
	type: FeedItemType
	title: string
	source: string
	sourceLogo?: string
	url: string
	imageUrl: string | null
	publishedAt: string
	status: ImpactStatus
	rank?: number | null // 1-10, либо null если "не анализировалась"
	cardId?: string | null
	cardRevision?: number
	contextVersion?: string
	pinned?: boolean // пользователь отметил как важное — наверху ленты
	sameEvent?: SameEventItem[] // другие публикации о том же событии
}

export interface SameEventItem {
	id: string
	title: string
	source: string
	url: string | null
	publishedAt: string | null
}

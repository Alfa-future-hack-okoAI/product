import type { AiSourceCitation } from './ai'

export interface CardCitation extends AiSourceCitation {
	kind: string
	page?: number | null
	lines?: [number, number] | null
}

export interface CardClaim {
	text: string
	kind: 'fact' | 'bank' | 'ai' | 'hypothesis'
}

export type FilterStatus = 'all' | 'high_risk' | 'opportunity' | 'unaccounted'
export type ImpactStatus =
	| 'high_risk'
	| 'risk'
	| 'opportunity'
	| 'unaccounted'
	| 'not_analyzed'
// Элемент с текстом и цитатой (для what_happened и bank_view)
export interface FactQuoteItem {
	text: string
	quote?: string | null
}

// Детальное наполнение карточки из объекта card
export interface HighlightCardDetails {
	whatHappened: FactQuoteItem[] // text + quote
	whyImportant: string[] // массив text
	consequences: string[] // массив text
	actions: string[] // массив text
	bankView: FactQuoteItem[] // text + quote
	hypotheses: string[] // массив text
}

// Карточка в разделе "Самое важное" (свернутый + развернутый вид)
export interface HighlightItem {
	id: string
	newsId: string
	title: string
	url: string
	source: string
	publishedAt: string // время выхода из article.published_at
	summary: string // краткое саммари из article.summary для свернутого вида
	status: ImpactStatus // high_risk | opportunity | unaccounted из card.status
	rank?: number
	score?: number
	level?: string
	details: HighlightCardDetails
	revision: number
	contextVersion: string
	eventSummary: string
	roleView?: { title: string; forYou: FactQuoteItem[]; actions: FactQuoteItem[] } | null
	generatedBy?: 'llm' | 'rules'
	citations: CardCitation[]
	companyFeatures: string[]
	disclaimer?: string
	impactClaims: { whyImportant: CardClaim[]; consequences: CardClaim[] }

	// Дублирующие плоские поля на случай, если HighlightCard.tsx обращается к ним напрямую:
	whatHappened: FactQuoteItem[]
	whyImportant: string[]
	consequences: string[]
	actions: string[]
	bankView: FactQuoteItem[]
	hypotheses: string[]
}

// Итоговый ответ для страницы AnalyticsSummaryPage
export interface NewsSummaryResponse {
	calculatedAt: string
	calculatedAtIso?: string
	company: {
		id: string
		name: string // Название компании
		description: string // Название основного ОКВЭД
		tags: string[] // Бизнес-модель, Город, Регион, ВЭД
	}
	counters: {
		highRisks: number // high_risk
		opportunities: number // opportunity
		unaccounted: number // unaccounted
		totalEvents: number // high_risk + opportunity + unaccounted
	}
	highlights: HighlightItem[]
}

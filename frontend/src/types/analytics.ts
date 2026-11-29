import type { CardBrief } from '@/services/impactTypes'
import type { AiSourceCitation } from './ai'
import type { SameEventItem } from './news'

export interface CardCitation extends AiSourceCitation {
	kind: string
	page?: number | null
	lines?: [number, number] | null
}

export interface ChainLink {
	text: string
	sourceIds: string[]
}

export interface CardClaim {
	text: string
	kind: 'fact' | 'bank' | 'ai' | 'hypothesis'
	quote?: string | null
	grounded?: boolean | null
	sourceIds: string[]
	chain?: ChainLink[]
}

export const CLAIM_BLOCK_LABELS = {
	what_happened: 'Что случилось',
	why_important: 'Почему важно',
	consequences: 'Последствия',
	actions: 'Что сделать',
	bank_view: 'Позиция альфа-банка',
	hypotheses: 'Гипотезы, не подтверждённые источником',
}

export type ClaimBlock = keyof typeof CLAIM_BLOCK_LABELS
export type CardClaims = Record<ClaimBlock, CardClaim[]>

export type FilterStatus = 'all' | 'high_risk' | 'opportunity' | 'unaccounted'
export type ImpactStatus =
	| 'high_risk'
	| 'risk'
	| 'opportunity'
	| 'unaccounted'
	| 'not_analyzed'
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
	statusLabel?: string
	rank?: number
	score?: number
	level?: string
	claims: CardClaims
	revision: number
	contextVersion: string
	eventSummary: string
	roleView?: { title: string; forYou: CardClaim[]; actions: CardClaim[]; brief?: CardBrief | null } | null
	withoutModel?: boolean
	notice?: string
	sameEvent?: SameEventItem[]
	citations: CardCitation[]
	companyFeatures: string[]
	disclaimer?: string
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

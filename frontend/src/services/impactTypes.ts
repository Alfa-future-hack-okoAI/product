import type { ImpactStatus, SameEventItem } from '@/types/news'
import type { CardClaim, CardCitation, CardClaims, ChainLink } from '@/types/analytics'

// Плашка карточки для беглого чтения (ML roleView.brief): любое поле может отсутствовать
export interface CardBrief {
	whatHappened?: string
	action?: string
	summary?: string
}

export interface ImpactClaim extends Omit<CardClaim, 'sourceIds' | 'chain'> {
	source_ids?: string[]
	chain?: (Omit<ChainLink, 'sourceIds'> & { source_ids: string[] })[]
}

export interface ImpactCard {
	card_id: string
	revision: number
	context_version: string
	status: ImpactStatus
	score: number
	level: string
	disclaimer?: string
	what_happened: ImpactClaim[]
	why_important: ImpactClaim[]
	consequences: ImpactClaim[]
	actions: ImpactClaim[]
	bank_view: ImpactClaim[]
	hypotheses: ImpactClaim[]
	sources: Record<string, {
		kind: string
		title?: string
		url?: string | null
		doc?: string
		text: string
		page?: number | null
		line_start?: number | null
		line_end?: number | null
		published_at?: string | null
	}>
	ml_card: { generated_by?: 'llm' | 'rules' } | null
}

export interface ImpactFeedItem {
	article: {
		news_id: string
		title: string
		source: string
		published_at: string | null
		url: string | null
		summary: string
		parse_note?: string | null
	}
	card: ImpactCard | null
	status: ImpactStatus
	rank: number | null
	rank_raw: number
	analysis_id?: string | null
	display: {
		id?: string
		pinned?: boolean
		statusLabel?: string | null
		imageUrl?: string | null
		sourceLogo?: string | null
		sameEvent?: SameEventItem[]
		notice?: string | null
	}
	highlight: {
		statusLabel?: string | null
		publishedAt?: string
		generatedBy?: 'llm' | 'rules'
		notice?: string | null
		sameEvent?: SameEventItem[]
		roleView?: { title: string; forYou: ImpactClaim[]; actions: ImpactClaim[]; brief?: CardBrief | null } | null
		details?: { citations?: CardCitation[]; claims?: Partial<CardClaims>; reasoningBasis?: { companyFeatures?: string[] } }
	} | null
}

export interface ImpactView {
	company_id: string
	items: ImpactFeedItem[]
	calculated_at?: string | null
	total: number
	counts: { news: number; high_risk: number; opportunity: number; unaccounted: number; total_events?: number | null }
	analysis: { processing: { finished_at: string } } | null
	company: { name?: string; okved_name?: string } | null
	display_company: { name?: string; description?: string; tags?: string[] } | null
}

import type { ImpactStatus, SameEventItem } from '@/types/news'
import type { CardClaim, CardCitation } from '@/types/analytics'

interface Claim extends CardClaim {
	quote?: string | null
}

export interface ImpactCard {
	card_id: string
	revision: number
	context_version: string
	status: ImpactStatus
	score: number
	level: string
	disclaimer?: string
	what_happened: Claim[]
	why_important: Claim[]
	consequences: Claim[]
	actions: Claim[]
	bank_view: Claim[]
	hypotheses: Claim[]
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
	}
	card: ImpactCard | null
	status: ImpactStatus
	rank: number | null
	rank_raw: number
	hidden_by_profile: boolean
	analysis_id?: string | null
	display: {
		id?: string
		pinned?: boolean
		statusLabel?: string | null
		imageUrl?: string | null
		sourceLogo?: string | null
		sameEvent?: SameEventItem[]
	}
	highlight: {
		publishedAt?: string
		whatHappened?: string
		summary?: string
		generatedBy?: 'llm' | 'rules'
		roleView?: { title: string; forYou: Claim[]; actions: Claim[] } | null
		details?: { citations?: CardCitation[]; reasoningBasis?: { companyFeatures?: string[] } }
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

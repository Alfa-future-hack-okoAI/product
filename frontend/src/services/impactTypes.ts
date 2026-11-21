import type { CardCitation, HighlightItem, ImpactStatus, SameEventItem } from '@/types/news'

type Claim = NonNullable<HighlightItem['card']>['actions'][number]

interface ImpactCard extends NonNullable<HighlightItem['card']> {
	card_id: string
	revision: number
	context_version: string
	status: ImpactStatus
	disclaimer?: string
	bank_view: Claim[]
	hypotheses: Claim[]
	sources: Record<string, {
		kind: string
		title?: string
		url?: string | null
		doc?: string
		text?: string
		page?: number | null
		line_start?: number | null
		line_end?: number | null
		lines?: [number, number] | null
		quote?: string
		published_at?: string | null
	}>
	ml_card: { generated_by?: HighlightItem['generatedBy'] }
}

export interface ImpactFeedItem {
	article: {
		news_id: string
		event_id: string
		title: string
		source: string
		published_at: string | null
		url: string | null
		summary: string
	}
	status: ImpactStatus
	rank: number | null
	card: ImpactCard | null
	display?: {
		id?: string
		pinned?: boolean
		imageUrl?: string | null
		sourceLogo?: string
		sameEvent?: SameEventItem[]
	}
	highlight?: HighlightItem | null
}

export interface ImpactView {
	items: ImpactFeedItem[]
	calculated_at?: string | null
	total: number
	counts: { news: number; high_risk: number; opportunity: number; total_events?: number | null }
	analysis: { processing: { finished_at: string } } | null
	company: { name?: string; okved_name?: string } | null
	display_company: { name?: string; description?: string; tags?: string[] } | null
}

export const cardCitations = (card: ImpactCard): CardCitation[] =>
	Object.entries(card.sources).map(([id, item]) => ({
		id,
		title: item.title ?? item.doc ?? id,
		url: item.url ?? null,
		quote: item.quote ?? item.text ?? '',
		page: item.page,
		lines: item.lines ?? (item.line_start && item.line_end ? [item.line_start, item.line_end] : null),
		publishedAt: item.published_at,
		isBankAnalytics: item.kind === 'alfa',
		kind: item.kind,
	}))

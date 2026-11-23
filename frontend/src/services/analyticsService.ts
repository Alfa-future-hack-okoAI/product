import { impactClient } from './apiClient'
import { readPreparedView } from './preparationService'
import { formatDateTime } from '@/lib/format'
import type { ImpactFeedItem, ImpactView } from './impactTypes'
import type { HighlightItem, NewsSummaryResponse } from '@/types/analytics'
import type { TimePeriod } from '@/types/news'

function mapHighlight({ card, article, highlight, rank }: ImpactFeedItem): HighlightItem | null {
	if (!card) return null
	const text = (claims: { text: string }[]) => claims.map(claim => claim.text)
	const details = {
		whatHappened: card.what_happened,
		whyImportant: text(card.why_important),
		consequences: text(card.consequences),
		actions: text(card.actions),
		bankView: card.bank_view,
		hypotheses: text(card.hypotheses),
	}
	return {
		...details,
		id: card.card_id,
		revision: card.revision,
		contextVersion: card.context_version,
		newsId: article.news_id,
		title: article.title,
		url: article.url ?? '',
		source: article.source,
		publishedAt: formatDateTime(highlight?.publishedAt ?? article.published_at),
		summary: highlight?.summary || details.whyImportant.join(' ') || article.summary,
		status: card.status,
		rank: rank ?? undefined,
		score: card.score,
		level: card.level,
		details,
		eventSummary: highlight?.whatHappened || text(card.what_happened).join(' ') || article.title,
		roleView: highlight?.roleView,
		generatedBy: highlight?.generatedBy ?? card.ml_card?.generated_by,
		disclaimer: card.disclaimer,
		companyFeatures: highlight?.details?.reasoningBasis?.companyFeatures ?? [],
		impactClaims: { whyImportant: card.why_important, consequences: card.consequences },
		citations: highlight?.details?.citations?.length ? highlight.details.citations :
			Object.entries(card.sources).map(([id, source], index) => ({
				id,
				kind: source.kind,
				label: `${source.kind === 'alfa' ? 'B' : 'N'}${index + 1}`,
				title: source.title ?? source.doc ?? article.title,
				url: source.url ?? null,
				quote: source.text,
				isBankAnalytics: source.kind === 'alfa',
				publishedAt: source.published_at ?? undefined,
				page: source.page,
				lines: source.line_start && source.line_end ? [source.line_start, source.line_end] : undefined,
			})),
	}
}

export async function fetchNewsSummary(
	companyId: string,
	period: TimePeriod,
	requestId?: string,
	options?: { waitForPreparation?: boolean },
): Promise<NewsSummaryResponse> {
	const read = async () => (await impactClient.get<ImpactView>('/summary', {
		params: { company_id: companyId, period, collapse: true, request_id: requestId },
	})).data
	const data = requestId || options?.waitForPreparation === false ? await read() : await readPreparedView(companyId, read)
	const calculatedAt = data.calculated_at ?? data.analysis?.processing.finished_at
	return {
		calculatedAt: formatDateTime(calculatedAt),
		calculatedAtIso: calculatedAt ?? undefined,
		company: {
			id: data.company_id,
			name: data.display_company?.name ?? data.company?.name ?? 'Аналитика компании',
			description: data.display_company?.description ?? data.company?.okved_name ?? '',
			tags: data.display_company?.tags ?? [],
		},
		counters: {
			highRisks: data.counts.high_risk,
			opportunities: data.counts.opportunity,
			unaccounted: data.counts.unaccounted,
			totalEvents: data.counts.total_events ?? data.counts.news,
		},
		highlights: data.items.map(mapHighlight).filter(item => item !== null),
	}
}

export async function sendCardFeedback(cardId: string, useful: boolean, reason?: string) {
	await impactClient.post(`/cards/${encodeURIComponent(cardId)}/feedback`, { useful, reason })
}

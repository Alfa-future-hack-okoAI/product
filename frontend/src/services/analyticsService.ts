import { impactClient } from './apiClient'
import { readPreparedView } from './preparationService'
import { formatDateTime } from '@/lib/format'
import { newsStatusLabel } from '@/lib/newsStatusLabel'
import type { ImpactClaim, ImpactFeedItem, ImpactView } from './impactTypes'
import { CLAIM_BLOCK_LABELS, type CardClaims, type ClaimBlock, type HighlightItem, type NewsSummaryResponse } from '@/types/analytics'
import type { TimePeriod } from '@/types/news'

const SOURCE_NAMES: Record<string, string> = {
	alfa: 'Альфа-Банк',
	news: 'Новость',
	company: 'Профиль компании',
	user: 'Уточнение пользователя',
	template: 'Правило',
	profile: 'Профиль показа',
	calc: 'Расчёт',
}

const mapClaim = ({ source_ids, chain, ...claim }: ImpactClaim) => ({
	...claim,
	sourceIds: source_ids ?? [],
	chain: chain?.map(link => ({ text: link.text, sourceIds: link.source_ids })),
})

function mapHighlight({ card, article, display, highlight, rank }: ImpactFeedItem): HighlightItem | null {
	if (!card) return null
	const roleView = highlight?.roleView
	const claims = Object.fromEntries((Object.keys(CLAIM_BLOCK_LABELS) as ClaimBlock[]).map(block => [
		block, highlight?.details?.claims?.[block] ?? card[block].map(mapClaim),
	])) as CardClaims
	const hypotheses = Object.values(claims).flat().filter(claim => claim.kind === 'hypothesis')
	for (const block of Object.keys(claims) as ClaimBlock[]) {
		if (block !== 'hypotheses') claims[block] = claims[block].filter(claim => claim.kind !== 'hypothesis')
	}
	claims.hypotheses = Array.from(new Set([...claims.hypotheses, ...hypotheses]))
	const related = new Map([...(display.sameEvent ?? []), ...(highlight?.sameEvent ?? [])]
		.map(item => [item.id.replaceAll('-', ''), item]))
	related.delete(article.news_id.replaceAll('-', ''))
	const citations = new Map(highlight?.details?.citations?.map(citation => [citation.id, citation]))
	return {
		id: card.card_id,
		revision: card.revision,
		contextVersion: card.context_version,
		newsId: article.news_id,
		title: article.title,
		url: article.url ?? '',
		source: article.source,
		publishedAt: formatDateTime(highlight?.publishedAt ?? article.published_at),
		summary: claims.consequences[0]?.text || claims.why_important.map(claim => claim.text).join(' ') || article.summary,
		status: card.status,
		statusLabel: newsStatusLabel(card.status, highlight?.statusLabel, card.level),
		rank: rank ?? undefined,
		score: card.score,
		level: card.level,
		claims,
		eventSummary: claims.what_happened[0]?.text || article.title,
		roleView: roleView && { title: roleView.title, forYou: roleView.forYou.map(mapClaim), actions: roleView.actions.map(mapClaim), brief: roleView.brief ?? null },
		withoutModel: (highlight?.generatedBy ?? card.ml_card?.generated_by) === 'rules',
		notice: highlight?.notice ?? undefined,
		sameEvent: [...related.values()],
		disclaimer: card.disclaimer,
		companyFeatures: highlight?.details?.reasoningBasis?.companyFeatures ?? [],
		citations: Object.entries(card.sources).map(([id, source], index) => citations.get(id) ?? ({
			id,
			kind: source.kind,
			label: `Источник ${index + 1}`,
			sourceName: SOURCE_NAMES[source.kind],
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
	options?: { waitForPreparation?: boolean; signal?: AbortSignal },
): Promise<NewsSummaryResponse> {
	const read = async () => (await impactClient.get<ImpactView>('/summary', {
		params: { company_id: companyId, period, collapse: true, request_id: requestId },
		signal: options?.signal,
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

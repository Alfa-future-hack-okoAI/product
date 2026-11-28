import { impactClient } from './apiClient'
import { formatDateTime } from '@/lib/format'
import { newsStatusLabel } from '@/lib/newsStatusLabel'
import type { ImpactView } from './impactTypes'
import type { NewsFeedItem, TimePeriod } from '@/types/news'

export const fetchNewsFeed = async (
	companyId: string,
	period: TimePeriod,
): Promise<NewsFeedItem[]> => {
	const read = async (page: number) => (await impactClient.get<ImpactView>('/feed', {
		params: { company_id: companyId, period, sort_by: 'rank', collapse: true, page, page_size: 100 },
	})).data

	const items: NewsFeedItem[] = []
	for (let page = 1; ; page++) {
		const data = await read(page)
		for (const { article, card, display, status, rank, rank_raw, analysis_id } of data.items) {
			items.push({
				id: display.id ?? article.news_id,
				title: article.title,
				url: article.url ?? '',
				source: article.source,
				sourceLogo: display.sourceLogo ?? undefined,
				imageUrl: display.imageUrl ?? undefined,
				publishedAt: formatDateTime(article.published_at),
				publishedAtIso: article.published_at ?? undefined,
				status,
				statusLabel: newsStatusLabel(status, display.statusLabel, card?.level),
				rank: rank ?? undefined,
				rankRaw: rank_raw,
				pinned: display.pinned,
				sameEvent: display.sameEvent,
				notice: display.notice ?? article.parse_note ?? undefined,
				cardId: card?.card_id,
				cardRevision: card?.revision,
				contextVersion: card?.context_version,
				analysisId: analysis_id ?? undefined,
			})
		}
		if (!data.items.length || items.length >= data.total) return items
	}
}

export type FeedAction = 'hide' | 'unhide' | 'pin' | 'unpin'

export async function sendFeedAction(companyId: string, eventId: string, action: FeedAction) {
	await impactClient.post(`/companies/${companyId}/feed/actions`, { event_id: eventId, action })
}

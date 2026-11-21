import { BI_API, apiClient } from './apiClient'
import { readPreparedView, requestAiPreparation } from './preparationService'
import type { ImpactView } from './impactTypes'
import { formatDateTime } from '@/lib/format'
import type { MlContext } from './session'
import type {
	NewsFeedItem,
	TimePeriod,
} from '@/types/news'

export const MOCK_FEED_DATA: NewsFeedItem[] = [
	{
		id: 'feed_001',
		type: 'news',
		title:
			'Глава КНР призвал предпринять все усилия для минимизации потерь после землетрясения',
		source: 'INTERFAX.RU',
		url: 'https://www.interfax.ru',
		imageUrl:
			'https://images.unsplash.com/photo-1541888946425-d09bb18086f6?auto=format&fit=crop&w=400&q=80',
		publishedAt: '05:59 - 23.10.26',
		status: 'unaccounted',
		rank: 1,
	},
	{
		id: 'feed_002',
		type: 'news',
		title:
			'Рынок акций РФ открылся в утреннюю сессию ростом индекса IMOEX на 0,1%',
		source: 'TASS.RU',
		url: 'https://tass.ru',
		imageUrl:
			'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=80',
		publishedAt: '05:59 - 23.10.26',
		status: 'high_risk',
		rank: 1,
	},
	{
		id: 'feed_003',
		type: 'news',
		title:
			'Экспорт продукции АПК РФ в КНР к середине октября превысил показатель за весь 2025 г.',
		source: 'ЦЕНТРОБАНК',
		url: 'https://cbr.ru',
		imageUrl:
			'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=400&q=80',
		publishedAt: '05:59 - 23.10.26',
		status: 'high_risk',
		rank: 3,
	},
	{
		id: 'feed_004',
		type: 'news',
		title: 'Маск снял ограничения с работы Starlink на Украине',
		source: 'INTERFAX.RU',
		url: 'https://www.interfax.ru',
		imageUrl:
			'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=400&q=80',
		publishedAt: '05:59 - 23.10.26',
		status: 'not_analyzed',
		rank: null,
	},
	{
		id: 'feed_005',
		type: 'news',
		title: 'Brent удерживается у максимумов из-за атак хуситов',
		source: 'ЦЕНТРОБАНК',
		url: 'https://cbr.ru',
		imageUrl:
			'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80',
		publishedAt: '05:59 - 23.10.26',
		status: 'opportunity',
		rank: 5,
	},
	{
		id: 'feed_006',
		type: 'alfa_analytics',
		title: 'Новость без картинки - ставим картинку по умолчанию',
		source: 'ЦЕНТРОБАНК',
		url: 'https://cbr.ru',
		imageUrl: null,
		publishedAt: '05:59 - 23.10.26',
		status: 'opportunity',
		rank: 1,
	},
]

// Заглушки остаются для вёрстки без бэкенда: VITE_USE_MOCKS=1 npm run dev
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === '1'

export const fetchNewsFeed = async (
	ctx: MlContext,
	period: TimePeriod = '24h',
): Promise<NewsFeedItem[]> => {
	if (USE_MOCKS) {
		return new Promise(resolve => {
			setTimeout(() => resolve(MOCK_FEED_DATA), 700)
		})
	}
	const fetchPage = async (page: number) => {
		const { data } = await apiClient.get<ImpactView>(`${BI_API}/feed`, {
			params: { company_id: ctx.companyId, period, status: 'all', sort_by: 'rank',
				collapse: true, page, page_size: 100 },
		})
		return data
	}
	const items: NewsFeedItem[] = []
	for (let page = 1; ; page++) {
		const data = page === 1
			? await readPreparedView(ctx.companyId, () => fetchPage(page))
			: await fetchPage(page)
		items.push(...data.items.map(({ article, display, card, status, rank }): NewsFeedItem => ({
			id: display?.id ?? article.event_id,
			type: 'news',
			title: article.title,
			url: article.url ?? '',
			source: article.source,
			publishedAt: formatDateTime(article.published_at),
			status,
			rank,
			imageUrl: display?.imageUrl ?? null,
			sourceLogo: display?.sourceLogo,
			pinned: display?.pinned,
			sameEvent: display?.sameEvent?.map(item => ({ ...item, publishedAt: formatDateTime(item.publishedAt) })),
			cardId: card?.card_id,
			cardRevision: card?.revision,
			contextVersion: card?.context_version,
		})))
		if (data.items.length === 0 || items.length >= data.total) return items
	}
}

export const triggerPeriodReport = async (
	ctx: MlContext,
	period: TimePeriod,
) => {
	return USE_MOCKS ? undefined : await requestAiPreparation(ctx.companyId, period)
}

// Меню новости: «Скрыть из ленты» / «Отметить как важное» и отмена.
// ML хранит это в профиле показа пользователя: скрытая новость пропадает
// из его ленты, отмеченная — наверху.
export type FeedAction = 'hide' | 'unhide' | 'pin' | 'unpin'

export const sendFeedAction = async (
	ctx: MlContext,
	eventId: string,
	action: FeedAction,
) => {
	if (USE_MOCKS) return
	await apiClient.post(`${BI_API}/companies/${ctx.companyId}/feed/actions`, { event_id: eventId, action })
}

// «Полезно / не полезно» под карточкой: идёт в метрики качества ML (/v1/quality)
export const sendCardFeedback = async (
	ctx: MlContext,
	cardId: string,
	useful: boolean,
	reason?: string,
) => {
	if (USE_MOCKS || !ctx.userId) return
	await apiClient.post(`${BI_API}/cards/${encodeURIComponent(cardId)}/feedback`, {
		useful,
		reason,
	})
}

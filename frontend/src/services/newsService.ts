import { apiClient } from './apiClient'
import { formatDateTime } from '@/lib/format'
import type { MlContext } from './session'
import type {
	NewsFeedItem,
	NewsSummaryResponse,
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

// Получение ленты новостей: GET /api/news/feed (ML-сервис).
export const fetchNewsFeed = async (
	ctx: MlContext,
	period: TimePeriod = '24h',
): Promise<NewsFeedItem[]> => {
	if (USE_MOCKS) {
		return new Promise(resolve => {
			setTimeout(() => resolve(MOCK_FEED_DATA), 700)
		})
	}
	const { data } = await apiClient.get<NewsFeedItem[]>('/api/news/feed', {
		params: { ...ctx, period, status: 'all', sortBy: 'rank' },
	})
	return data.map(item => ({
		...item,
		publishedAt: formatDateTime(item.publishedAt),
		sameEvent: item.sameEvent?.map(x => ({
			...x,
			publishedAt: formatDateTime(x.publishedAt),
		})),
	}))
}

// Запрос анализа новостей за период: POST /api/news/summary/regenerate.
// ML достраивает карточки по самым связанным новостям периода (до 5) и
// возвращает свежую сводку. С моделью это занимает до минуты.
export const triggerPeriodReport = async (
	ctx: MlContext,
	period: TimePeriod,
): Promise<NewsSummaryResponse | null> => {
	if (USE_MOCKS) return null
	const { data } = await apiClient.post<NewsSummaryResponse>(
		'/api/news/summary/regenerate',
		{ ...ctx, period },
	)
	return data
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
	await apiClient.post('/api/news/feed/actions', { ...ctx, eventId, action })
}

// «Полезно / не полезно» под карточкой: идёт в метрики качества ML (/v1/quality)
export const sendCardFeedback = async (
	ctx: MlContext,
	cardId: string,
	useful: boolean,
	reason?: string,
) => {
	if (USE_MOCKS || !ctx.userId) return
	await apiClient.post('/api/news/feedback', {
		cardId,
		userId: ctx.userId,
		useful,
		reason,
	})
}

// import axios from 'axios';
import type { NewsFeedItem, TimePeriod } from '@/types/news'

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

// Получение ленты новостей: GET /api/news/feed
export const fetchNewsFeed = async (
	companyId: string,
	period: TimePeriod = '24h',
): Promise<NewsFeedItem[]> => {
	// Когда подключишь бэк:
	// const { data } = await axios.get<NewsFeedItem[]>('/api/news/feed', {
	//   params: { companyId, period, status: 'all', sortBy: 'rank' },
	// });
	// return data;

	return new Promise(resolve => {
		setTimeout(() => resolve(MOCK_FEED_DATA), 700)
	})
}

// Запрос анализа всех новостей за период: POST /api/news/summary/regenerate
export const triggerPeriodReport = async (
	companyId: string,
	period: TimePeriod,
) => {
	// const { data } = await axios.post('/api/news/summary/regenerate', { companyId, period });
	// return data;
	return Promise.resolve({ ok: true })
}

// Инициация резюме по одной новости в ИИ-чате: POST /api/ai/chat
export const requestSingleNewsAiSummary = async (
	companyId: string,
	feedItemId: string,
) => {
	// const { data } = await axios.post('/api/ai/chat', {
	//   companyId,
	//   message: 'Подготовь резюме и оценку влияния по этой новости',
	//   contextFeedItemId: feedItemId,
	// });
	// return data;
	return Promise.resolve({ replyId: 'msg_reply_001' })
}

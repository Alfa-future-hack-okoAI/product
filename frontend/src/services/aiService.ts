import { fetchNewsSummary } from './analyticsService'
import type { AiDigestResponse, AiSourceCitation } from '@/types/ai'
import type { HighlightItem } from '@/types/analytics'
import type { TimePeriod } from '@/types/news'

const forReader = (item: HighlightItem) => item.roleView?.forYou[0]?.text || item.summary
const nextStep = (item: HighlightItem) => item.roleView?.actions[0]?.text || item.claims.actions[0]?.text

const EMPTY_DIGEST: AiDigestResponse = {
	messageId: 'digest_empty',
	createdAt: new Date().toISOString(),
	greeting: 'Анализ компании ещё готовится. Задайте вопрос о новости, ставке или курсе — отвечу со ссылками на источники.',
	triggers: [],
	businessImpact: [],
	recommendedActions: [],
}

export const fetchAiDigest = async (companyId: string): Promise<AiDigestResponse> => {
	const data = await fetchNewsSummary(companyId, '7d')
	const top = data.highlights.slice(0, 3)
	if (!top.length) return EMPTY_DIGEST
	return {
		messageId: `digest_${data.calculatedAtIso || Date.now()}`,
		createdAt: data.calculatedAtIso || new Date().toISOString(),
		greeting: 'Собрал главное за неделю: события, которые касаются вашей компании, и что с ними делать.',
		triggers: top.map(item => ({
			id: item.id,
			text: item.eventSummary,
			sources: item.citations.slice(0, 2),
		})),
		businessImpact: top.map(forReader).filter(Boolean),
		recommendedActions: top.map(nextStep).filter(Boolean),
	}
}

const PERIOD_TEXT: Record<TimePeriod, string> = { '24h': 'за сутки', '3d': 'за 3 дня', '7d': 'за неделю' }

interface AnalyticsReport {
	content: string
	citations: AiSourceCitation[]
	suggestions: string[]
}

export async function fetchAnalyticsReport(
	companyId: string,
	period: TimePeriod,
	requestId?: string,
): Promise<AnalyticsReport> {
	const data = await fetchNewsSummary(companyId, period, requestId)
	const top = data.highlights.slice(0, 5)
	const when = PERIOD_TEXT[period]
	if (!top.length) {
		return {
			content: requestId
				? `Отчёт ${when} готов. За этот период нет карточек для вашей компании и роли. Можно спросить о любой новости или о прогнозе Альфа-Банка.`
				: `Аналитика ${when} ещё не готова: важных для компании событий пока нет. Можно спросить о любой новости или о прогнозе Альфа-Банка.`,
			citations: [],
			suggestions: [
				'Что Альфа-Банк думает о ключевой ставке?',
				'Как курс рубля скажется на нашей компании?',
			],
		}
	}
	const lines = top.map((item, index) => {
		const step = nextStep(item)
		return `${index + 1}. ${item.eventSummary}\n   Для вас: ${forReader(item)}${step ? `\n   Что сделать: ${step}` : ''}`
	})
	return {
		content: `Аналитика ${when}: ${data.counters.highRisks} рисков и ${data.counters.opportunities} возможностей среди главных событий.\n\n` + lines.join('\n\n'),
		citations: [...new Map(top.flatMap(item => item.citations.slice(0, 1)).map(citation => [citation.id, citation])).values()],
		suggestions: [
			'Какой из этих рисков самый срочный для нас?',
			'Что сделать в первую очередь на этой неделе?',
			'Как Альфа-Банк оценивает эти события?',
		],
	}
}

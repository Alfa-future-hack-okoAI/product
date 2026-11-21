import { BI_API, apiClient } from './apiClient'
import { refreshPresentation, waitForPreparation } from './preparationService'
import { cardCitations, type ImpactFeedItem, type ImpactView } from './impactTypes'
import { formatDateTime } from '@/lib/format'
import type { MlContext } from './session'
import type { HighlightItem, NewsSummaryResponse, TimePeriod } from '@/types/news'

export const MOCK_SUMMARY_DATA: NewsSummaryResponse = {
	calculatedAt: '14.10.26 - 10:00',
	company: {
		name: 'СтройСнаб “Белодама”',
		description:
			'Торговля оптовая прочими строительными материалами и изделиями',
		tags: [
			'оптовая торговля',
			'региональный',
			'b2b',
			'калининградская область',
			'без вэд',
		],
	},
	counters: {
		highRisks: 3,
		opportunities: 5,
		totalEvents: 248,
	},
	highlights: [
		{
			id: 'hl_001',
			relatedFeedItemId: 'feed_001',
			status: 'high_risk',
			publishedAt: '14.10.26 в 09:42',
			whatHappened:
				'Минпромторг допустил, что приостановка льготного автокредитования может снизить производство и продажи «АвтоВАЗа» до конца текущего года на 20-25%.',
			summary:
				'Риск: если охлаждение потребительского спроса (сигналом которого служит оценка по «АвтоВАЗу») затронет закупки федеральных торговых сетей, выручка оптового поставщика стройматериалов может снизиться, что при УСН напрямую уменьшит налоговую базу.',
			affectedAreas: ['закупки', 'себестоимость'],
		},
		{
			id: 'hl_002',
			relatedFeedItemId: 'feed_002',
			status: 'unaccounted',
			publishedAt: '14.10.26 в 09:42',
			whatHappened:
				'OFAC продлила до 21 ноября лицензию, разрешающую переговоры и условные соглашения о продаже LUKOIL International GmbH — зарубежных активов «ЛУКОЙЛа»; любые сделки требуют отдельного одобрения OFAC.',
			summary:
				'Риск (гипотеза): если санкционная неопределённость вокруг «ЛУКОЙЛа» повлияет на топливные издержки поставщиков стройматериалов, маржа компании может сжаться — но данных о пересмотре цен поставщиками в источниках нет.',
			affectedAreas: ['закупки', 'себестоимость'],
		},
		{
			id: 'hl_003',
			relatedFeedItemId: 'feed_003',
			status: 'high_risk',
			publishedAt: '14.10.26 в 09:42',
			whatHappened:
				'Минпромторг допустил, что приостановка льготного автокредитования может снизить производство и продажи «АвтоВАЗа» до конца текущего года на 20-25%.',
			summary:
				'Риск: если охлаждение потребительского спроса (сигналом которого служит оценка по «АвтоВАЗу») затронет закупки федеральных торговых сетей, выручка оптового поставщика стройматериалов может снизиться, что при УСН напрямую уменьшит налоговую базу.',
			affectedAreas: ['закупки', 'себестоимость'],
			details: {
				whatHappenedFull:
					'Минпромторг допустил, что приостановка льготного автокредитования может снизить производство и продажи «АвтоВАЗа» до конца текущего года на 20-25%. Оценку 22 октября озвучил замдиректора департамента Минпромторга Дмитрий Клементьев на совещании по программам господдержки спроса в автопроме.',
				whyImportant:
					'Профиль показывает высокую концентрацию закупок: доля крупнейшего поставщика ≥40%, а все платежи контрагентам с начала года (45 млн ₽) ушли одному получателю.',
				consequences:
					'Риск: если охлаждение потребительского спроса (сигналом которого служит оценка по «АвтоВАЗу») затронет закупки федеральных торговых сетей, выручка оптового поставщика стройматериалов может снизиться, что при УСН напрямую уменьшит налоговую базу. Риск концентрации: зависимость закупок от одного поставщика (доля крупнейшего ≥40%, все платежи — одному получателю) делает компанию чувствительной к сбоям на стороне этого поставщика. Гипотеза: переориентация спроса с услуг на товары, отмеченная аналитиками Альфа-Банка, может частично поддержать товарную торговлю, но данные не позволяют утверждать это применительно к оптовым поставкам стройматериалов.',
				recommendedActions: [
					'Уточните у клиента, какая доля выручки связана с потребительским спросом (в т.ч. через федеральные торговые сети), а какая — со строительной/инфраструктурной конъюнктурой: от этого зависит, передаётся ли охлаждение автоспроса на компанию и нужно ли пересматривать уровень риска.',
					'Запросите у клиента план отгрузок основного поставщика и прогноз закупок на ближайшие месяцы, чтобы оценить устойчивость цепочки поставок при концентрации на одном поставщике.',
					'Уточните объект налогообложения на УСН («доходы» или «доходы минус расходы») и структуру выручки по месяцам, чтобы оценить чувствительность налоговой нагрузки к возможному падению продаж.',
				],
				bankAssessment: {
					opinion:
						'Аналитики Альфа-Банка (отчёт от 31.07.2026) отмечают переориентацию спроса с потребления услуг на потребление товаров, что поддерживает повышенное инфляционное давление.',
					referenceDocument: 'Отчёт ЦМИ Альфа-Банка от 31.07.2026',
				},
				reasoningBasis: {
					companyFeatures: ['MAINOKVED_CODE', 'SUPPLIER_CONCENTRATION'],
					sourceCitations: ['Отчёт ЦМИ Альфа-Банка от 31.07.2026'],
					hypotheses: [
						'Компания «СтройСнаб «Белодама» относится к разделу G (торговля), а по каналу влияния для торговли и услуг задан статус high_risk с уровнем medium: торговля и услуги первыми теряют выручку при охлаждении спроса.',
						'Со слов пользователя, основной покупатель — федеральные торговые сети, а налоговый режим — УСН; это значит, что любое сжатие спроса у сетей напрямую отражается на налоговой базе компании.',
					],
				},
			},
		},
		{
			id: 'hl_004',
			relatedFeedItemId: 'feed_004',
			status: 'opportunity',
			publishedAt: '14.10.26 в 09:42',
			whatHappened:
				'Аналитики единогласно ожидают, что ЦБ РФ на ближайшем заседании сохранит ключевую ставку на уровне 14% после паузы, начавшейся 11 сентября.',
			summary:
				'Риск (гипотеза): если санкционная неопределённость вокруг «ЛУКОЙЛа» повлияет на топливные издержки поставщиков стройматериалов, маржа компании может сжаться — но данных о пересмотре цен поставщиками в источниках нет.',
			affectedAreas: ['закупки', 'себестоимость'],
		},
	],
}

const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === '1'

function mapHighlight(item: ImpactFeedItem): HighlightItem | null {
	const { card, article, highlight } = item
	if (!card) return null
	const text = (claims: { text: string }[]) => claims.map(claim => claim.text).join(' ')
	return {
		...highlight,
		id: card.card_id,
		revision: card.revision,
		contextVersion: card.context_version,
		relatedFeedItemId: highlight?.relatedFeedItemId ?? article.event_id,
		status: card.status,
		publishedAt: formatDateTime(highlight?.publishedAt ?? article.published_at),
		whatHappened: highlight?.whatHappened || text(card.what_happened) || article.title,
		summary: highlight?.summary || text(card.why_important) || article.summary,
		affectedAreas: highlight?.affectedAreas ?? [],
		generatedBy: highlight?.generatedBy ?? card.ml_card.generated_by,
		disclaimer: card.disclaimer,
		card,
		details: highlight?.details ?? {
			whatHappenedFull: text(card.what_happened),
			whyImportant: text(card.why_important),
			consequences: text(card.consequences),
			recommendedActions: card.actions.map(claim => claim.text),
			bankAssessment: { opinion: text(card.bank_view) },
			reasoningBasis: { companyFeatures: [], sourceCitations: [],
				hypotheses: card.hypotheses.map(claim => claim.text) },
			citations: cardCitations(card),
		},
	}
}

export const fetchNewsSummary = async (
	ctx: MlContext,
	period: TimePeriod = '24h',
	requestId?: string,
): Promise<NewsSummaryResponse> => {
	if (USE_MOCKS) return MOCK_SUMMARY_DATA
	if (!requestId) {
		await waitForPreparation(ctx.companyId).catch(() => undefined)
		await refreshPresentation(ctx.companyId).catch(() => undefined)
	}
	const { data } = await apiClient.get<ImpactView>(`${BI_API}/summary`, {
		params: { company_id: ctx.companyId, period, collapse: true, request_id: requestId },
	})
	return {
		calculatedAt: formatDateTime(data.calculated_at ?? data.analysis?.processing.finished_at),
		company: {
			name: data.display_company?.name ?? data.company?.name ?? 'Аналитика компании',
			description: data.display_company?.description ?? data.company?.okved_name,
			tags: data.display_company?.tags ?? [],
		},
		counters: {
			highRisks: data.counts.high_risk,
			opportunities: data.counts.opportunity,
			totalEvents: data.counts.total_events ?? data.counts.news,
		},
		highlights: data.items.map(mapHighlight).filter((item): item is HighlightItem => item !== null),
	}
}

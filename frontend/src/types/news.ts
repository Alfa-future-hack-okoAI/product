export type FilterStatus = 'all' | ImpactStatus
export type ImpactStatus =
	| 'high_risk'
	| 'opportunity'
	| 'unaccounted'
	| 'not_analyzed'
export type TimePeriod = '24h' | '3d' | '7d'
export type FeedItemType = 'news' | 'alfa_analytics'

export interface HighlightDetails {
	whatHappenedFull: string
	whyImportant: string
	consequences: string
	recommendedActions: string[]
	bankAssessment: {
		opinion: string
		referenceDocument?: string
	}
	reasoningBasis: {
		companyFeatures: string[]
		sourceCitations: string[]
		hypotheses?: string[] // Текстовые пункты для блока "гипотезы, не подтверждённые источником"
	}
}

export interface HighlightItem {
	id: string
	relatedFeedItemId: string
	status: ImpactStatus
	publishedAt: string
	whatHappened: string
	summary: string
	affectedAreas: string[]
	details?: HighlightDetails
}

export interface NewsSummaryResponse {
	calculatedAt: string
	company: {
		name: string
		description?: string
		tags: string[]
	}
	counters: {
		highRisks: number
		opportunities: number
		totalEvents: number
	}
	highlights: HighlightItem[]
}

export interface NewsFeedItem {
	id: string
	type: FeedItemType
	title: string
	source: string
	sourceLogo?: string
	url: string
	imageUrl: string | null
	publishedAt: string
	status: ImpactStatus
	rank?: number | null // 1-5, либо null если "не анализировалась"
}
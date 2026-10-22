export type ImpactStatus = 'high_risk' | 'opportunity' | 'unaccounted'
export type FilterStatus = 'all' | ImpactStatus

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

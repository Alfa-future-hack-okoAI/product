export type TimePeriod = '24h' | '3d' | '7d'

export type ImpactStatus =
	| 'high_risk'
	| 'risk'
	| 'opportunity'
	| 'unaccounted'
	| 'not_analyzed'

// UI-модель карточки, которую ждет NewsFeedCard.tsx
export interface NewsFeedItem {
	id: string
	title: string
	url: string
	source: string
	sourceLogo?: string
	publishedAt: string
	status: ImpactStatus
	hiddenByProfile: boolean
	rank?: number
	rankRaw?: number
	imageUrl?: string
	cardId?: string
	cardRevision?: number
	contextVersion?: string
	pinned?: boolean
	sameEvent?: SameEventItem[]
	analysisId?: string
}

// Точная структура блока display из JSON
export interface SameEventItem {
	id: string
	title: string
	source: string
	url: string | null
	publishedAt: string | null
}

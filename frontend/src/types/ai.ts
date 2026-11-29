export interface AiSourceCitation {
	id: string
	kind?: string
	label: string // Например, "Статья 1..."
	title: string // Заголовок статьи для превью при наведении
	url: string | null // ссылка на новость; у отчётов банка ссылки нет — показываем цитату
	isBankAnalytics: boolean
	sourceName?: string // Например, "ЦМИ Альфа-Банк" или "ТАСС"
	publishedAt?: string
	quote?: string // дословный фрагмент источника, на который опирается утверждение
}

export interface DigestTrigger {
	id: string
	text: string
	sources: AiSourceCitation[]
}

// Карточка под предложением дайджеста-входа (ML GET /v1/digest → BI → Insight)
export interface DigestEntryCard {
	cardId: string
	newsId: string | null
	title: string
	publishedAt: string | null
	status: string
	level: string
	statusLabel: string
	// три строки карточки для дайджеста в чате (ML digest.with_lines); у дайджестов до 28.11 их нет
	revision?: number | null
	whatHappened?: string | null
	forCompany?: string | null
	check?: string | null
}

export interface DigestEntrySide {
	text: string | null
	cards: DigestEntryCard[]
	fromEarlierWeeks?: boolean // возможностей за неделю нет — речь о возможностях прошлых недель
}

// Два предложения — точка входа: риски и возможности. Нет у старых дайджестов и когда ML не ответил.
export interface DigestEntry {
	risks: DigestEntrySide
	opportunities: DigestEntrySide
}

export interface AiDigestResponse {
	messageId: string
	createdAt: string
	greeting: string
	triggers: DigestTrigger[]
	businessImpact: string[]
	recommendedActions: string[]
	entry?: DigestEntry | null
}

export interface AiTraceInfo {
	status: string
	statusDescription: string
	model: string | null
	executedSteps: string[]
	companyFactorsUsed: string[]
}

export interface CardChanges {
	from_version: number
	to_version: number
	rebuilt: boolean
	status?: { was: string; now: string }
	channels: { template: string; channel: string; was: string | null; now: string | null }[]
	blocks: Partial<Record<import('./analytics').ClaimBlock, { added: string[]; removed: string[] }>>
}

export interface AiChatReplyResponse {
	replyId: string
	createdAt: string
	content: string
	citations: AiSourceCitation[]
	trace: AiTraceInfo
	changes?: CardChanges
}

export interface ChatMessage {
	id: string
	role: 'user' | 'assistant'
	content: string
	citations?: AiSourceCitation[]
	trace?: AiTraceInfo
	changes?: CardChanges
	isStreaming?: boolean
	suggestions?: string[] // вопросы, которые можно задать одним нажатием
}

export interface AiSourceCitation {
	id: string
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

export interface AiDigestResponse {
	messageId: string
	createdAt: string
	greeting: string
	triggers: DigestTrigger[]
	businessImpact: string[]
	recommendedActions: string[]
}

export interface AiTraceInfo {
	status: string
	statusDescription: string
	model: string | null
	executedSteps: string[]
	companyFactorsUsed: string[]
}

export interface AiChatReplyResponse {
	replyId: string
	createdAt: string
	content: string
	citations: AiSourceCitation[]
	trace: AiTraceInfo
}

export interface ChatMessage {
	id: string
	role: 'user' | 'assistant'
	content: string
	citations?: AiSourceCitation[]
	trace?: AiTraceInfo
	isStreaming?: boolean
	suggestions?: string[] // вопросы, которые можно задать одним нажатием
}

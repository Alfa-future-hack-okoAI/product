import { apiClient } from './apiClient'

// Чат «Око AI»: POST /api/ai/chat (ML-сервис), форма — front-api.md.

export interface ChatCitation {
	id: string
	label: string // «B6», «N2» — так источник помечен в тексте ответа: [B6]
	title: string
	url: string | null
	quote?: string // дословный фрагмент источника
	isBankAnalytics: boolean
}

export interface ChatReply {
	replyId: string
	createdAt: string
	content: string
	citations: ChatCitation[]
	disclaimer?: string
	trace: {
		status: string
		statusDescription: string
		model: string | null
		executedSteps: string[]
		companyFactorsUsed: string[]
	}
}

export const sendChatMessage = async (params: {
	companyId: string
	message: string
	role?: string
	contextFeedItemId?: string
}): Promise<ChatReply> => {
	const { data } = await apiClient.post<ChatReply>('/api/ai/chat', params)
	return data
}

import { retryWhileSlow } from '@/lib/apiError'
import { apiClient } from './apiClient'
import type { MlContext } from './session'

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

export const sendChatMessage = async (
	ctx: MlContext,
	message: string,
	contextFeedItemId?: string,
): Promise<ChatReply> => {
	// одна попытка — не дольше 50 с: при обрыве ML продолжит считать, а
	// следующая попытка дождётся того же расчёта
	const { data } = await retryWhileSlow(() =>
		apiClient.post<ChatReply>(
			'/api/ai/chat',
			{ ...ctx, message, contextFeedItemId },
			{ timeout: 50_000 },
		),
	)
	return data
}

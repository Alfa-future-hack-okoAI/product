import { isAxiosError } from 'axios'
import { INSIGHT_API, apiClient } from './apiClient'
import { waitForPreparation } from './preparationService'
import type { MlContext } from './session'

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
	conversation_id?: string
	card?: unknown
	company?: unknown
	profile?: unknown
	applied?: unknown
	presentation_sync?: 'pending' | 'synced'
	trace: {
		status: string
		statusDescription: string
		model: string | null
		executedSteps: string[]
		companyFactorsUsed: string[]
	}
}

export interface ChatCard {
	id: string
	revision: number
	contextVersion?: string
}

interface Turn {
	sequence: number
	message: string
	card_id?: string
	status: 'pending' | 'completed' | 'outcome_unknown'
	response?: ChatReply
}

const conversationKey = (ctx: MlContext) => `oko:conversation:${ctx.userId}:${ctx.companyId}`

export const fetchChatHistory = async (ctx: MlContext): Promise<Turn[]> => {
	const key = conversationKey(ctx)
	const id = localStorage.getItem(key)
	if (!id) return []
	const turns: Turn[] = []
	let cursor = 0
	try {
		for (;;) {
			const { data } = await apiClient.get<{ turns: Turn[]; next_after_sequence?: number }>(
				`${INSIGHT_API}/conversations/${encodeURIComponent(id)}/history`,
				{ params: { company_id: ctx.companyId, after_sequence: cursor } },
			)
			turns.push(...data.turns)
			if (!data.next_after_sequence || data.next_after_sequence <= cursor) return turns
			cursor = data.next_after_sequence
		}
	} catch (error) {
		if (!isAxiosError(error) || error.response?.status !== 404) throw error
		localStorage.removeItem(key)
		return []
	}
}

export const sendChatMessage = async (
	ctx: MlContext,
	message: string,
	card?: ChatCard,
): Promise<ChatReply> => {
	await waitForPreparation(ctx.companyId)
	const storageKey = conversationKey(ctx)
	const body = {
		company_id: ctx.companyId,
		message,
		conversation_id: localStorage.getItem(storageKey) ?? undefined,
		card_id: card?.id,
		revision: card?.revision,
		context_version: card?.contextVersion,
	}
	const key = crypto.randomUUID()
	for (let attempt = 0; ; attempt++) {
		try {
			const { data } = await apiClient.post<ChatReply>(`${INSIGHT_API}/chat`, body, {
				headers: { 'Idempotency-Key': key },
				timeout: 215_000,
			})
			if (data.conversation_id) localStorage.setItem(storageKey, data.conversation_id)
			return data
		} catch (error) {
			if (!isAxiosError(error)) throw error
			const returnedId = error.response?.headers['x-conversation-id']
			if (typeof returnedId === 'string') localStorage.setItem(storageKey, returnedId)
			const status = error.response?.status
			const code = error.response?.data?.error?.code
			if (code === 'outcome_unknown') {
				throw new Error('Исход запроса неизвестен. Проверьте историю диалога перед повтором.', { cause: error })
			}
			if (attempt >= 1 || (status !== undefined && status !== 502 && status !== 504)) throw error
		}
	}
}

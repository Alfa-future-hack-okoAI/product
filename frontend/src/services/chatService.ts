import { isAxiosError } from 'axios'
import { impactClient, insightClient } from './apiClient'
import { ensureCompanyAnalysis, refreshPresentation } from './preparationService'
import type { AiChatReplyResponse, AiSourceCitation, ChatMessage } from '@/types/ai'
import type { ImpactCard } from './impactTypes'

interface ChatReply extends AiChatReplyResponse {
	disclaimer?: string
	conversation_id?: string
	card?: unknown
	company?: unknown
	profile?: unknown
	applied?: unknown
	presentation_sync?: 'pending' | 'synced'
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

const conversationKey = (companyId: string) => `oko:conversation:${localStorage.getItem('user_id')}:${companyId}`

export const fetchChatHistory = async (companyId: string): Promise<Turn[]> => {
	const key = conversationKey(companyId)
	const id = localStorage.getItem(key)
	if (!id) return []
	const turns: Turn[] = []
	let cursor = 0
	try {
		for (;;) {
			const { data } = await insightClient.get<{ turns: Turn[]; next_after_sequence?: number }>(
				`/conversations/${encodeURIComponent(id)}/history`,
				{ params: { company_id: companyId, after_sequence: cursor } },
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
	companyId: string,
	message: string,
	history: Pick<ChatMessage, 'role' | 'content'>[],
	card?: ChatCard,
	contextFeedItemId?: string,
): Promise<ChatReply> => {
	await ensureCompanyAnalysis(companyId, { resumeOnly: true })
	const storageKey = conversationKey(companyId)
	const body = {
		company_id: companyId,
		message,
		history: history.slice(-20).map(({ role, content }) => ({
			role, content: Array.from(content).slice(0, 4000).join(''),
		})),
		context_feed_item_id: contextFeedItemId,
		conversation_id: localStorage.getItem(storageKey) ?? undefined,
		card_id: card?.id,
		revision: card?.revision,
		context_version: card?.contextVersion,
	}
	const key = crypto.randomUUID()
	for (let attempt = 0; ; attempt++) {
		try {
			const { data } = await insightClient.post<ChatReply>('/chat', body, {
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

export function chatCitations(citations: AiSourceCitation[] = []): AiSourceCitation[] {
	return citations.map(citation => {
		if (citation.kind === 'template' || citation.id.startsWith('template:')) {
			return { ...citation, sourceName: 'Правило' }
		}
		return { ...citation, sourceName: citation.sourceName ??
			(citation.isBankAnalytics ? 'Аналитика Альфа-Банка' : 'Новость') }
	})
}

export async function syncChatChanges(companyId: string, reply: ChatReply, card?: ChatCard) {
	if (reply.company) await ensureCompanyAnalysis(companyId, { force: true })
	const rebuilt = reply.card && reply.changes?.rebuilt !== false
	if (reply.company || (reply.profile || rebuilt) && reply.presentation_sync !== 'synced') {
		await refreshPresentation(companyId)
	}
	if (!card || (!rebuilt && !reply.company)) return card
	return fetchCurrentChatCard(card.id)
}

export async function fetchCurrentChatCard(cardId: string): Promise<ChatCard> {
	const { data } = await impactClient.get<Pick<ImpactCard, 'revision' | 'context_version'>>(
		`/cards/${encodeURIComponent(cardId)}`,
	)
	return { id: cardId, revision: data.revision, contextVersion: data.context_version }
}

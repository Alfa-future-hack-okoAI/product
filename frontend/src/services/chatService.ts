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

export interface ChatHistoryTurn {
	sequence: number
	message: string
	idempotency_key?: string
	created_at?: string
	card_id?: string
	status: 'pending' | 'completed' | 'outcome_unknown'
	response?: ChatReply
}

export interface ChatSubmission {
	idempotencyKey: string
	bodyBytes: string
	message: string
	conversationId: string
}

const conversationKey = (companyId: string) => `oko:conversation:${localStorage.getItem('user_id')}:${localStorage.getItem('user_role')}:${companyId}`
const legacyConversationKey = (companyId: string) => `oko:conversation:${localStorage.getItem('user_id')}:${companyId}`

export const fetchChatHistory = async (companyId: string): Promise<ChatHistoryTurn[]> => {
	const key = conversationKey(companyId)
	const id = localStorage.getItem(key) ?? localStorage.getItem(legacyConversationKey(companyId))
	if (!id) return []
	const turns: ChatHistoryTurn[] = []
	let cursor = 0
	try {
		for (;;) {
			const { data } = await insightClient.get<{ turns: ChatHistoryTurn[]; next_after_sequence?: number }>(
				`/conversations/${encodeURIComponent(id)}/history`,
				{ params: { company_id: companyId, after_sequence: cursor } },
			)
			turns.push(...data.turns.map(turn => ({
				...turn,
				response: turn.response && { ...turn.response, citations: chatCitations(turn.response.citations) },
			})))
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
	submission: ChatSubmission,
	signal?: AbortSignal,
): Promise<ChatReply> => {
	await ensureCompanyAnalysis(companyId, { resumeOnly: true })
	const storageKey = conversationKey(companyId)
	for (let attempt = 0; ; attempt++) {
		try {
			const { data } = await insightClient.post<ChatReply>('/chat', submission.bodyBytes, {
				headers: { 'Content-Type': 'application/json', 'Idempotency-Key': submission.idempotencyKey },
				transformRequest: [(body: unknown) => body],
				timeout: 215_000,
				signal,
			})
			if (data.conversation_id) localStorage.setItem(storageKey, data.conversation_id)
			return { ...data, citations: chatCitations(data.citations) }
		} catch (error) {
			if (!isAxiosError(error)) throw error
			const returnedId = error.response?.headers['x-conversation-id']
			if (typeof returnedId === 'string') localStorage.setItem(storageKey, returnedId)
			const status = error.response?.status
			const code = error.response?.data?.error?.code
			if (code === 'outcome_unknown') {
				throw error
			}
			if (attempt >= 1 || (status !== undefined && status !== 502 && status !== 504)) throw error
		}
	}
}

export function toCitation(value: unknown, index = 0): AiSourceCitation | null {
	if (!value || typeof value !== 'object') return null
	const raw = value as Record<string, unknown>
	if (typeof raw.label !== 'string' && typeof raw.title !== 'string' && typeof raw.id !== 'string') return null
	return {
		id: typeof raw.id === 'string' ? raw.id : `citation_${index + 1}`,
		kind: typeof raw.kind === 'string' ? raw.kind : undefined,
		label: typeof raw.label === 'string' ? raw.label : `Источник ${index + 1}`,
		title: typeof raw.title === 'string' ? raw.title : (typeof raw.label === 'string' ? raw.label : 'Источник'),
		url: typeof raw.url === 'string' ? raw.url : null,
		isBankAnalytics: raw.isBankAnalytics === true || raw.is_bank_analytics === true,
		sourceName: typeof raw.sourceName === 'string' ? raw.sourceName :
			(typeof raw.source_name === 'string' ? raw.source_name : undefined),
		publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt :
			(typeof raw.published_at === 'string' ? raw.published_at : undefined),
		quote: typeof raw.quote === 'string' ? raw.quote : undefined,
	}
}

export function chatCitations(citations: unknown[] = []): AiSourceCitation[] {
	return citations.flatMap((value, index) => {
		const citation = toCitation(value, index)
		if (!citation) return []
		if (citation.kind === 'template' || citation.id.startsWith('template:')) {
			return { ...citation, sourceName: 'Правило' }
		}
		return { ...citation, sourceName: citation.sourceName ??
			(citation.isBankAnalytics ? 'Аналитика Альфа-Банка' : 'Новость') }
	})
}

export const createChatSubmission = (
	companyId: string,
	conversationId: string,
	message: string,
	history: Pick<ChatMessage, 'role' | 'content'>[],
	card?: ChatCard,
	contextFeedItemId?: string,
): ChatSubmission => {
	const body = {
		company_id: companyId,
		message,
		history: history.slice(-20).map(({ role, content }) => ({
			role, content: Array.from(content).slice(0, 4000).join(''),
		})),
		context_feed_item_id: contextFeedItemId,
		conversation_id: conversationId,
		card_id: card?.id,
		revision: card?.revision,
		context_version: card?.contextVersion,
	}
	return {
		idempotencyKey: crypto.randomUUID(),
		bodyBytes: JSON.stringify(body),
		message,
		conversationId,
	}
}

export const fetchChatTurnBySequence = async (
	conversationId: string,
	companyId: string,
	sequence: number,
	signal?: AbortSignal,
): Promise<ChatHistoryTurn | undefined> => {
	const { data } = await insightClient.get<{ turns: ChatHistoryTurn[] }>(
		`/conversations/${encodeURIComponent(conversationId)}/history`,
		{ params: { company_id: companyId, after_sequence: sequence - 1, limit: 1 }, signal },
	)
	const turn = data.turns.find(item => item.sequence === sequence)
	return turn && {
		...turn,
		response: turn.response && { ...turn.response, citations: chatCitations(turn.response.citations) },
	}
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

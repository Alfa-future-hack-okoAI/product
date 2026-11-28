import type { AiDigestResponse, AiSourceCitation, AiTraceInfo, CardChanges } from '@/types/ai'
import { chatCitations } from './chatService'
import { insightClient } from './apiClient'

export interface TimelineTurnResponse {
	replyId: string
	createdAt: string
	content: string
	citations: AiSourceCitation[]
	trace: AiTraceInfo
	changes?: CardChanges
}

export interface TimelineTurn {
	idempotency_key: string
	message: string
	created_at: string
	status: 'pending' | 'completed' | 'outcome_unknown'
	response?: TimelineTurnResponse
}

export type TimelineItem =
	| { kind: 'turn'; sequence: number; turn: TimelineTurn }
	| { kind: 'digest'; sequence: number; digest: AiDigestResponse }

export interface TimelinePage {
	items: TimelineItem[]
	nextCursor: string | null
	previousCursor: string | null
	hasMoreNewer: boolean
}

export interface DefaultConversation {
	conversation_id: string
	company_id: string
	created_at: string
	updated_at: string
}

interface RawTimelineItem {
	kind: 'turn' | 'digest'
	sequence: number
	turn?: Omit<TimelineTurn, 'response'> & {
		response?: Omit<TimelineTurnResponse, 'citations'> & { citations: unknown[] }
	}
	digest?: AiDigestResponse
}

const normalizeTimelineItem = (item: RawTimelineItem): TimelineItem | null => {
	if (item.kind === 'turn' && item.turn) {
		return {
			kind: 'turn',
			sequence: item.sequence,
			turn: {
				idempotency_key: item.turn.idempotency_key,
				message: item.turn.message,
				created_at: item.turn.created_at,
				status: item.turn.status,
				response: item.turn.response && {
					...item.turn.response,
					citations: chatCitations(item.turn.response.citations),
				},
			},
		}
	}
	if (item.kind === 'digest' && item.digest) {
		return { kind: 'digest', sequence: item.sequence, digest: item.digest }
	}
	return null
}

export const putDefaultConversation = async (companyId: string, signal?: AbortSignal) => {
	const { data } = await insightClient.put<DefaultConversation>('/conversations/default', {
		company_id: companyId,
	}, { signal })
	return data
}

export const fetchConversationTimeline = async (
	conversationId: string,
	companyId: string,
	cursor?: { after?: string; before?: string },
	signal?: AbortSignal,
): Promise<TimelinePage> => {
	const { data } = await insightClient.get<{
		items: RawTimelineItem[]
		nextCursor: string | null
		previousCursor: string | null
		hasMoreNewer: boolean
	}>(`/conversations/${encodeURIComponent(conversationId)}/timeline`, {
		params: { company_id: companyId, limit: 20, ...cursor },
		signal,
	})
	return {
		items: data.items.map(normalizeTimelineItem).filter((item): item is TimelineItem => item !== null),
		nextCursor: data.nextCursor,
		previousCursor: data.previousCursor,
		hasMoreNewer: data.hasMoreNewer,
	}
}

export const fetchLatestSavedDigest = async (companyId: string, signal?: AbortSignal) => {
	type ConversationPage = { items: DefaultConversation[]; next_cursor: string | null }
	const conversations: DefaultConversation[] = []
	let cursor: string | null = null
	do {
		const { data }: { data: ConversationPage } = await insightClient.get<ConversationPage>('/conversations', {
			params: { company_id: companyId, cursor }, signal,
		})
		conversations.push(...data.items)
		cursor = data.next_cursor
	} while (cursor)

	// Дайджест публикуется в основной диалог, но список включает и прежние диалоги.
	conversations.sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
	for (const conversation of conversations) {
		let page = await fetchConversationTimeline(conversation.conversation_id, companyId, undefined, signal)
		for (;;) {
			const latest = page.items.findLast(item => item.kind === 'digest')
			if (latest?.kind === 'digest') return latest.digest
			if (!page.previousCursor) break
			page = await fetchConversationTimeline(
				conversation.conversation_id, companyId, { before: page.previousCursor }, signal,
			)
		}
	}
	return null
}

const turnProgress = { pending: 0, outcome_unknown: 1, completed: 2 } as const

export const mergeTimelineItems = (...pages: TimelineItem[][]): TimelineItem[] => {
	const bySequence = new Map<number, TimelineItem>()
	const stableSequence = new Map<string, number>()
	for (const item of pages.flat()) {
		const stableId = item.kind === 'turn'
			? `turn:${item.turn.idempotency_key}`
			: `digest:${item.digest.messageId}`
		const existingSequence = stableSequence.get(stableId)
		if (existingSequence !== undefined) {
			const existing = bySequence.get(existingSequence)
			if (item.kind === 'turn' && existing?.kind === 'turn') {
				// Pages and history can arrive out of order. Never regress a resolved turn.
				if (turnProgress[item.turn.status] < turnProgress[existing.turn.status]) continue
				bySequence.set(existingSequence, {
					...item,
					sequence: existingSequence,
					turn: {
						...existing.turn,
						...item.turn,
						response: item.turn.response ? {
							...item.turn.response,
							changes: item.turn.response.changes ?? existing.turn.response?.changes,
						} : existing.turn.response,
					},
				})
			}
			continue
		}
		const current = bySequence.get(item.sequence)
		if (!current) {
			bySequence.set(item.sequence, item)
			stableSequence.set(stableId, item.sequence)
			continue
		}
	}
	return [...bySequence.values()].sort((a, b) => a.sequence - b.sequence)
}

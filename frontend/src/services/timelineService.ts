import type { AiDigestResponse, AiTraceInfo, CardChanges } from '@/types/ai'
import { chatCitations } from './chatService'
import { insightClient } from './apiClient'

export interface TimelineTurnResponse {
	replyId: string
	createdAt: string
	content: string
	citations: unknown[]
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
	turn?: TimelineTurn
	digest?: AiDigestResponse & { triggers: { sources?: unknown[] }[] }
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
		return {
			kind: 'digest',
			sequence: item.sequence,
			digest: {
				...item.digest,
				triggers: (item.digest.triggers ?? []).map(trigger => ({
					...trigger,
					sources: chatCitations(trigger.sources ?? []),
				})),
			},
		}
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
		if (item.kind === 'digest' && current.kind === 'digest') {
			// Published digests are immutable. Keep the first server payload we received.
			continue
		}
		if (item.kind === 'turn' && current.kind === 'turn') {
			const sameTurn = current.turn.idempotency_key === item.turn.idempotency_key
			bySequence.set(item.sequence, {
				...item,
				turn: {
					...item.turn,
					response: item.turn.response ? {
						...item.turn.response,
						changes: item.turn.response.changes ?? (sameTurn ? current.turn.response?.changes : undefined),
					} : (sameTurn ? current.turn.response : undefined),
				},
			})
			stableSequence.set(stableId, item.sequence)
		}
	}
	return [...bySequence.values()].sort((a, b) => a.sequence - b.sequence)
}

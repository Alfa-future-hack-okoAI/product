import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { isAxiosError } from 'axios'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUp } from 'feather-icons-react'
import type { ChatMessage } from '@/types/ai'
import type { TimePeriod } from '@/types/news'
import { fetchAnalyticsReport, type AnalyticsReport } from '@/services/aiService'
import {
	chatCitations,
	createChatSubmission,
	fetchChatTurnBySequence,
	sendChatMessage,
	syncChatChanges,
	type ChatSubmission,
	type ChatCard,
} from '@/services/chatService'
import {
	fetchConversationTimeline,
	mergeTimelineItems,
	putDefaultConversation,
	type TimelineItem,
} from '@/services/timelineService'
import { getSavedActiveCompanyId, isSavedCompanyAddedByInn } from '@/services/profileService'
import { AiDigestBlock } from '@/components/ai-chat/AiDigestBlock'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ChatMessageItem } from '@/components/ai-chat/ChatMessageItem'
import { SourceBadgeGroup } from '@/components/ai-chat/SourceBadge'
import { AiAboutModal } from '@/components/modals/AiAboutModal'
import { AiWarningModal } from '@/components/modals/AiWarningModal'
import okoLogoRed from '@/assets/oko-logo-ai.svg'

const NEWS_QUESTION = 'Что эта новость значит для моей компании и что делать?'
const INITIAL_GREETING = 'Задайте вопрос о новостях, ключевой ставке, курсе валют или влиянии событий на вашу компанию — отвечу со ссылками на источники.'
const PENDING_POLL_MS = 8_000

type SubmitReply = Awaited<ReturnType<typeof sendChatMessage>>
type AttemptStatus = 'sending' | 'delivery_error' | 'timed_out' | 'rejected' | 'outcome_unknown' | 'completed'

interface PersistedChatAttempt {
	submission: ChatSubmission
	createdAt: string
	status: AttemptStatus
	response?: SubmitReply
	errorMessage?: string
}

interface InitialTimeline {
	items: TimelineItem[]
	afterCursor: string | null
	previousCursor: string | null
}

const scopeKeyFor = (userId: string, companyId: string, role: string) =>
	`${userId || 'unknown-user'}:${companyId}:${role || 'unknown-role'}`

const pendingKeyFor = (scopeKey: string, conversationId: string) =>
	`oko:pending-chat:${scopeKey}:${conversationId}`

const readChatScope = () => JSON.stringify([
	getSavedActiveCompanyId(), localStorage.getItem('user_id'), localStorage.getItem('user_role'),
	isSavedCompanyAddedByInn(),
])

const subscribeToChatScope = (notify: () => void) => {
	window.addEventListener('storage', notify)
	return () => window.removeEventListener('storage', notify)
}

const getErrorInfo = (error: unknown) => {
	if (!isAxiosError(error)) return { status: undefined, code: undefined }
	const body = error.response?.data as { error?: { code?: unknown } } | undefined
	return {
		status: error.response?.status,
		code: typeof body?.error?.code === 'string' ? body.error.code : undefined,
	}
}

const errorMessageFor = (error: unknown) => {
	const { status, code } = getErrorInfo(error)
	if (code === 'outcome_unknown') return 'Insight сохранил исход запроса как неизвестный. Проверьте ленту; повтор будет отправлен с тем же ключом и телом.'
	if (code === 'context_version_conflict' || code === 'ml_context_conflict' || code === 'ml_card_conflict' ||
		code === 'card_revision_conflict' || code === 'stale_context') return 'Контекст новости устарел. Обновите карточку новости и попробуйте снова.'
	if (code === 'idempotency_key_reused') return 'Этот ключ запроса уже связан с другим содержимым. Проверьте ленту и отправьте вопрос заново.'
	if (status === 404) return 'Диалог или компания больше недоступны.'
	if (status === 409) return 'Insight отклонил запрос из-за конфликта. Проверьте контекст и повторите сохранённый запрос.'
	if (status === 504) return 'Сервер не подтвердил доставку за отведённое время. Повтор будет использовать тот же запрос.'
	if (status === 401) return 'Сессия требует обновления. Войдите снова, если запрос не продолжится.'
	if (status !== undefined) return `Не удалось отправить вопрос (HTTP ${status}). Исход можно проверить в ленте.`
	return 'Не удалось подтвердить доставку из-за сетевой ошибки. Повтор будет использовать тот же запрос.'
}

const readPersistedAttempt = (storageKey: string, conversationId: string): PersistedChatAttempt | null => {
	try {
		const raw = localStorage.getItem(storageKey)
		if (!raw) return null
		const parsed = JSON.parse(raw) as PersistedChatAttempt
		if (parsed.submission?.conversationId !== conversationId ||
			typeof parsed.submission.idempotencyKey !== 'string' ||
			typeof parsed.submission.bodyBytes !== 'string') return null
		if (parsed.status === 'sending') {
			return {
				...parsed,
				status: 'delivery_error',
				errorMessage: 'Отправка была прервана до подтверждения. Проверьте ленту или повторите тот же запрос.',
			}
		}
		if (parsed.response) parsed.response = { ...parsed.response, citations: chatCitations(parsed.response.citations) }
		return parsed
	} catch {
		return null
	}
}

const messagesForHistory = (items: TimelineItem[], analyticsContext: AnalyticsReport | null) => {
	const history: Pick<ChatMessage, 'role' | 'content'>[] = []
	for (const item of items) {
		if (item.kind !== 'turn' || item.turn.status !== 'completed') continue
		history.push({ role: 'user', content: item.turn.message })
		if (item.turn.response) history.push({ role: 'assistant', content: item.turn.response.content })
	}
	if (analyticsContext) history.push({ role: 'assistant', content: analyticsContext.content })
	return history
}

const fetchInitialTimeline = async (
	conversationId: string,
	companyId: string,
	signal: AbortSignal,
): Promise<InitialTimeline> => {
	const pages: TimelineItem[][] = []
	let page = await fetchConversationTimeline(conversationId, companyId, undefined, signal)
	pages.push(page.items)
	const previousCursor = page.previousCursor
	let afterCursor = page.nextCursor
	while (page.hasMoreNewer && afterCursor) {
		const cursorUsed = afterCursor
		page = await fetchConversationTimeline(conversationId, companyId, { after: cursorUsed }, signal)
		if (page.items.length === 0) break
		pages.push(page.items)
		afterCursor = page.nextCursor ?? cursorUsed
		if (afterCursor === cursorUsed && page.hasMoreNewer) break
	}
	return { items: mergeTimelineItems(...pages), afterCursor, previousCursor }
}

// /ai                                  — единая серверная лента Insight
// /ai?contextFeedItemId=<id>           — новость передана как контекст и один раз задаётся вопрос
// /ai?from=analytics&period=7d         — аналитика показана отдельным контекстом, вопросы сохраняются в Insight
export const AiChatPage = () => {
	const scope = useSyncExternalStore(subscribeToChatScope, readChatScope)
	const companyId = getSavedActiveCompanyId()
	const { search, key } = useLocation()
	if (!companyId) return <Navigate to='/profile' replace />
	return <ErrorBoundary key={`${scope}:${search}:${key}`}><AiChat companyId={companyId} /></ErrorBoundary>
}

const AiChat = ({ companyId }: { companyId: string }) => {
	const isInnCompany = isSavedCompanyAddedByInn()
	const [searchParams] = useSearchParams()
	const { state } = useLocation()
	const autoQuestionId = typeof state?.autoQuestionId === 'string' ? state.autoQuestionId : undefined
	const contextFeedItemId = searchParams.get('contextFeedItemId') || undefined
	const title = searchParams.get('title')
	const cardId = searchParams.get('cardId')
	const revision = Number(searchParams.get('revision'))
	const card = useRef<ChatCard | undefined>(cardId && revision > 0 ? {
		id: cardId, revision, contextVersion: searchParams.get('contextVersion') ?? undefined,
	} : undefined)
	const fromAnalytics = searchParams.get('from') === 'analytics'
	const requestedPeriod = searchParams.get('period')
	const period: TimePeriod = requestedPeriod === '24h' || requestedPeriod === '3d' ? requestedPeriod : '7d'
	const analyticsRequestId = searchParams.get('requestId') ?? undefined
	const newsQuestion = title ? `Что новость «${title}» значит для моей компании и что делать?` : NEWS_QUESTION
	const userId = localStorage.getItem('user_id') || ''
	const userRole = localStorage.getItem('user_role') || ''
	const scopeKey = scopeKeyFor(userId, companyId, userRole)
	const scrollContainerRef = useRef<HTMLDivElement>(null)
	const activeControllersRef = useRef(new Set<AbortController>())
	const scopeActiveRef = useRef(true)
	const initRequestRef = useRef(0)
	const initialControllerRef = useRef<AbortController | null>(null)
	const sendingRef = useRef(false)
	const conversationIdRef = useRef('')
	const pendingStorageKeyRef = useRef('')
	const pendingAttemptRef = useRef<PersistedChatAttempt | null>(null)
	const timelineItemsRef = useRef<TimelineItem[]>([])
	const afterCursorRef = useRef<string | null>(null)
	const previousCursorRef = useRef<string | null>(null)
	const afterInFlightRef = useRef(false)
	const afterQueuedRef = useRef(false)
	const beforeInFlightRef = useRef(false)
	const pendingHistoryInFlightRef = useRef(new Set<number>())
	const autoQuestionHandledRef = useRef(false)
	const scrollRestoreRef = useRef<{ entry: HTMLElement; top: number } | null>(null)
	const shouldScrollBottomRef = useRef(true)
	const isNearBottomRef = useRef(true)
	const refreshNewerRef = useRef<() => void>(() => undefined)
	const initializeTimelineRef = useRef<() => void>(() => undefined)
	const refreshPendingTurnsRef = useRef<() => void>(() => undefined)
	const [timelineItems, setTimelineItems] = useState<TimelineItem[]>([])
	const [conversationId, setConversationId] = useState('')
	const [previousCursor, setPreviousCursor] = useState<string | null>(null)
	const [pendingAttempt, setPendingAttempt] = useState<PersistedChatAttempt | null>(null)
	const [analyticsContext, setAnalyticsContext] = useState<AnalyticsReport | null>(null)
	const [analyticsError, setAnalyticsError] = useState('')
	const [inputValue, setInputValue] = useState('')
	const [isLoadingChat, setIsLoadingChat] = useState(!isInnCompany)
	const [isGenerating, setIsGenerating] = useState(false)
	const [isLoadingOlder, setIsLoadingOlder] = useState(false)
	const [initialError, setInitialError] = useState('')
	const [timelineNotice, setTimelineNotice] = useState('')
	const [isPollingPaused, setIsPollingPaused] = useState(false)
	const [streamingReplyIds, setStreamingReplyIds] = useState<Set<string>>(() => new Set())
	const [animatedDigestIds, setAnimatedDigestIds] = useState<Set<string>>(() => new Set())

	const createController = useCallback(() => {
		const controller = new AbortController()
		activeControllersRef.current.add(controller)
		return controller
	}, [])

	const releaseController = useCallback((controller: AbortController) => {
		activeControllersRef.current.delete(controller)
	}, [])

	const isScopeCurrent = useCallback(() =>
		scopeActiveRef.current &&
		getSavedActiveCompanyId() === companyId &&
		(localStorage.getItem('user_id') || '') === userId &&
		(localStorage.getItem('user_role') || '') === userRole,
	[companyId, userId, userRole])

	const commitTimelineItems = useCallback((items: TimelineItem[]) => {
		timelineItemsRef.current = items
		setTimelineItems(items)
	}, [])

	const mergeIntoTimeline = useCallback((...pages: TimelineItem[][]) => {
		const merged = mergeTimelineItems(timelineItemsRef.current, ...pages)
		commitTimelineItems(merged)
		return merged
	}, [commitTimelineItems])

	const persistAttempt = useCallback((attempt: PersistedChatAttempt) => {
		pendingAttemptRef.current = attempt
		setPendingAttempt(attempt)
		if (pendingStorageKeyRef.current) {
			try { localStorage.setItem(pendingStorageKeyRef.current, JSON.stringify(attempt)) } catch { /* storage may be unavailable */ }
		}
	}, [])

	const clearAttempt = useCallback(() => {
		pendingAttemptRef.current = null
		setPendingAttempt(null)
		try { if (pendingStorageKeyRef.current) localStorage.removeItem(pendingStorageKeyRef.current) } catch { /* storage may be unavailable */ }
	}, [])

	const reconcileAttempt = useCallback((items: TimelineItem[]) => {
		const attempt = pendingAttemptRef.current
		if (!attempt) return
		const match = items.find(item => item.kind === 'turn' && item.turn.idempotency_key === attempt.submission.idempotencyKey)
		if (match?.kind !== 'turn') return
		if (match.turn.status === 'completed') clearAttempt()
		else if (match.turn.status === 'outcome_unknown' && attempt.status !== 'outcome_unknown' && attempt.status !== 'completed') {
			persistAttempt({ ...attempt, status: 'outcome_unknown', errorMessage: 'Исход запроса неизвестен. Повтор будет использовать тот же запрос.' })
		}
	}, [clearAttempt, persistAttempt])

	const markPollingAuthError = useCallback((error: unknown) => {
		const { status } = getErrorInfo(error)
		if (status === 401 || status === 404) {
			afterQueuedRef.current = false
			setIsPollingPaused(true)
		}
		if (status === 401) setTimelineNotice('Не удалось обновить сессию. Войдите снова, чтобы продолжить.')
	}, [])

	const executeAttempt = useCallback(async (attempt: PersistedChatAttempt) => {
		if (!isScopeCurrent() || sendingRef.current) return
		sendingRef.current = true
		const controller = createController()
		persistAttempt(attempt)
		setTimelineNotice('')
		setIsGenerating(true)
		try {
			const reply = await sendChatMessage(companyId, attempt.submission, controller.signal)
			if (!isScopeCurrent() || controller.signal.aborted) return
			const completed: PersistedChatAttempt = { ...attempt, status: 'completed', response: reply, errorMessage: undefined }
			if (pendingAttemptRef.current?.submission.idempotencyKey === attempt.submission.idempotencyKey) persistAttempt(completed)
			setStreamingReplyIds(previous => new Set(previous).add(reply.replyId))
			shouldScrollBottomRef.current = true
			refreshNewerRef.current()
			try {
				const updated = await syncChatChanges(companyId, reply, card.current, controller.signal)
				if (!controller.signal.aborted && isScopeCurrent()) card.current = updated
			} catch {
				if (!controller.signal.aborted && isScopeCurrent()) {
					setTimelineNotice('Изменение принято. Новая версия аналитики пока не появилась в Business Impact.')
				}
			}
		} catch (error) {
			if (controller.signal.aborted || !isScopeCurrent()) return
			markPollingAuthError(error)
			const { code, status } = getErrorInfo(error)
			const failed: PersistedChatAttempt = {
				...attempt,
				status: code === 'outcome_unknown' ? 'outcome_unknown' : status === 504 ? 'timed_out' :
					status === 409 || status === 404 ? 'rejected' : 'delivery_error',
				errorMessage: errorMessageFor(error),
			}
			if (pendingAttemptRef.current?.submission.idempotencyKey === attempt.submission.idempotencyKey &&
				pendingAttemptRef.current.status !== 'outcome_unknown') persistAttempt(failed)
			refreshNewerRef.current()
		} finally {
			sendingRef.current = false
			releaseController(controller)
			if (isScopeCurrent()) setIsGenerating(false)
		}
	}, [companyId, createController, isScopeCurrent, markPollingAuthError, persistAttempt, releaseController])

	const submitQuestion = useCallback((
		text: string,
		options?: { conversationId?: string; historyItems?: TimelineItem[]; allowDuringLoad?: boolean },
	) => {
		const targetConversation = options?.conversationId || conversationIdRef.current
		if (!targetConversation || sendingRef.current || isGenerating || (isLoadingChat && !options?.allowDuringLoad)) return
		const history = messagesForHistory(options?.historyItems ?? timelineItemsRef.current, analyticsContext)
		const submission = createChatSubmission(companyId, targetConversation, text, history, card.current, contextFeedItemId)
		const attempt: PersistedChatAttempt = {
			submission,
			createdAt: new Date().toISOString(),
			status: 'sending',
		}
		shouldScrollBottomRef.current = true
		void executeAttempt(attempt)
	}, [analyticsContext, companyId, contextFeedItemId, executeAttempt, isGenerating, isLoadingChat])

	const initializeTimeline = useCallback(async (mergeExisting = true) => {
		if (isInnCompany || !isScopeCurrent() ||
			(initialControllerRef.current && !initialControllerRef.current.signal.aborted)) return
		const initRequestId = ++initRequestRef.current
		const controller = createController()
		initialControllerRef.current = controller
		const wasEmpty = timelineItemsRef.current.length === 0
		setIsLoadingChat(timelineItemsRef.current.length === 0)
		setInitialError('')
		try {
			let currentConversationId = conversationIdRef.current
			if (!currentConversationId) {
				const conversation = await putDefaultConversation(companyId, controller.signal)
				if (controller.signal.aborted || !isScopeCurrent()) return
				currentConversationId = conversation.conversation_id
				conversationIdRef.current = currentConversationId
				setConversationId(currentConversationId)
				try { localStorage.setItem(`oko:conversation:${userId}:${userRole}:${companyId}`, currentConversationId) } catch { /* storage may be unavailable */ }
			}
			pendingStorageKeyRef.current = pendingKeyFor(scopeKey, currentConversationId)
			const savedAttempt = readPersistedAttempt(pendingStorageKeyRef.current, currentConversationId)
			if (savedAttempt && !pendingAttemptRef.current) persistAttempt(savedAttempt)
			const initial = await fetchInitialTimeline(currentConversationId, companyId, controller.signal)
			if (initRequestId !== initRequestRef.current || !isScopeCurrent() || controller.signal.aborted) return
			afterCursorRef.current = initial.afterCursor
			previousCursorRef.current = initial.previousCursor
			setPreviousCursor(initial.previousCursor)
			const merged = mergeExisting
				? mergeTimelineItems(timelineItemsRef.current, initial.items)
				: initial.items
			commitTimelineItems(merged)
			setIsPollingPaused(false)
			setTimelineNotice('')
			setInitialError('')
			if (wasEmpty) shouldScrollBottomRef.current = true
			reconcileAttempt(merged)
			if (contextFeedItemId && autoQuestionId && !autoQuestionHandledRef.current &&
				!pendingAttemptRef.current && !merged.some(item => item.kind === 'turn' && item.turn.status === 'pending')) {
				autoQuestionHandledRef.current = true
				const navigationKey = `oko:auto-news:${scopeKey}:${autoQuestionId}`
				let alreadyStarted = false
				try {
					alreadyStarted = sessionStorage.getItem(navigationKey) === 'started'
					sessionStorage.setItem(navigationKey, 'started')
				} catch { /* session storage may be unavailable */ }
				if (!alreadyStarted) {
					submitQuestion(newsQuestion, { conversationId: currentConversationId, historyItems: merged, allowDuringLoad: true })
				}
			}
		} catch (error) {
			if (!controller.signal.aborted && isScopeCurrent() && initRequestId === initRequestRef.current) {
				markPollingAuthError(error)
				const status = getErrorInfo(error).status
				setInitialError(status === 404
					? 'Диалог или компания недоступны.'
					: status === 401
						? 'Не удалось обновить сессию. Войдите снова и повторите загрузку.'
						: 'Не удалось загрузить ленту. Проверьте соединение и повторите попытку.')
			}
		} finally {
			if (initialControllerRef.current === controller) initialControllerRef.current = null
			releaseController(controller)
			if (initRequestId === initRequestRef.current && isScopeCurrent()) setIsLoadingChat(false)
		}
	}, [autoQuestionId, companyId, contextFeedItemId, createController, isInnCompany, isScopeCurrent, markPollingAuthError, persistAttempt, reconcileAttempt, commitTimelineItems, releaseController, scopeKey, submitQuestion, userId, userRole, newsQuestion])

	useEffect(() => {
		initializeTimelineRef.current = () => { void initializeTimeline(true) }
	}, [initializeTimeline])

	useEffect(() => {
		const initRequest = initRequestRef
		const activeControllers = activeControllersRef.current
		scopeActiveRef.current = true
		void initializeTimelineRef.current()
		return () => {
			scopeActiveRef.current = false
			initRequest.current++
			activeControllers.forEach(controller => controller.abort())
			activeControllers.clear()
		}
	}, [scopeKey, isInnCompany])

	useEffect(() => {
		if (!fromAnalytics || isInnCompany) return
		let active = true
		const controller = createController()
		void fetchAnalyticsReport(companyId, period, analyticsRequestId, { signal: controller.signal }).then(report => {
			if (active && isScopeCurrent()) {
				setAnalyticsContext(report)
				setAnalyticsError('')
				shouldScrollBottomRef.current = true
			}
		}).catch(() => {
			if (active && isScopeCurrent() && !controller.signal.aborted) setAnalyticsError('Не удалось загрузить сводку аналитики. Можно задать вопрос без неё.')
		})
		return () => { active = false; controller.abort(); releaseController(controller) }
	}, [analyticsRequestId, companyId, createController, fromAnalytics, isInnCompany, isScopeCurrent, period, releaseController])

	const refreshNewer = useCallback(async () => {
		const currentConversation = conversationIdRef.current
		let cursor: string | null = afterCursorRef.current
		if (!currentConversation || !cursor || initialControllerRef.current || isPollingPaused || !isScopeCurrent()) return
		if (afterInFlightRef.current) {
			afterQueuedRef.current = true
			return
		}
		afterInFlightRef.current = true
		const controller = createController()
		try {
			for (;;) {
				const cursorUsed: string = cursor
				const page = await fetchConversationTimeline(currentConversation, companyId, { after: cursorUsed }, controller.signal)
				if (!isScopeCurrent() || controller.signal.aborted) return
				if (page.items.length > 0) {
					if (isNearBottomRef.current) shouldScrollBottomRef.current = true
					const previousDigests = new Set(timelineItemsRef.current.flatMap(item => item.kind === 'digest' ? [item.digest.messageId] : []))
					const merged = mergeIntoTimeline(page.items)
					const newDigests = merged.flatMap(item => item.kind === 'digest' && !previousDigests.has(item.digest.messageId) ? [item.digest.messageId] : [])
					if (newDigests.length) setAnimatedDigestIds(previous => new Set([...previous, ...newDigests]))
					reconcileAttempt(merged)
					cursor = page.nextCursor ?? cursorUsed
					afterCursorRef.current = cursor
				}
				if (!page.hasMoreNewer || page.items.length === 0 || cursor === cursorUsed) break
			}
			setTimelineNotice('')
		} catch (error) {
			if (!controller.signal.aborted && isScopeCurrent()) {
				markPollingAuthError(error)
				if (getErrorInfo(error).status === 400) {
					void initializeTimeline(true)
				} else if (getErrorInfo(error).status === 404) {
					setTimelineNotice('Диалог или компания больше недоступны.')
				} else if (!isAxiosError(error) || getErrorInfo(error).status !== 401) {
					setTimelineNotice('Не удалось обновить ленту. Загруженные сообщения сохранены.')
				}
			}
		} finally {
			releaseController(controller)
			afterInFlightRef.current = false
			if (afterQueuedRef.current) {
				afterQueuedRef.current = false
				if (isScopeCurrent() && !controller.signal.aborted) queueMicrotask(() => refreshNewerRef.current())
			}
		}
	}, [companyId, createController, initializeTimeline, isPollingPaused, isScopeCurrent, markPollingAuthError, mergeIntoTimeline, reconcileAttempt, releaseController])
	useEffect(() => {
		refreshNewerRef.current = () => { void refreshNewer() }
	}, [refreshNewer])

	useEffect(() => {
		if (!conversationId || isLoadingChat || isPollingPaused || isInnCompany) return
		const timer = window.setInterval(() => { void refreshNewerRef.current() }, 30_000)
		return () => window.clearInterval(timer)
	}, [conversationId, isInnCompany, isLoadingChat, isPollingPaused])

	const refreshPendingTurns = useCallback(async () => {
		const currentConversation = conversationIdRef.current
		const pending = timelineItemsRef.current.filter((item): item is Extract<TimelineItem, { kind: 'turn' }> =>
			item.kind === 'turn' && item.turn.status === 'pending')
		for (const item of pending) {
			if (pendingHistoryInFlightRef.current.has(item.sequence) || isPollingPaused || !isScopeCurrent()) continue
			pendingHistoryInFlightRef.current.add(item.sequence)
			const controller = createController()
			try {
				const updated = await fetchChatTurnBySequence(currentConversation, companyId, item.sequence, controller.signal)
				if (!updated || controller.signal.aborted || !isScopeCurrent()) continue
				const refreshedItem: TimelineItem = {
					kind: 'turn',
					sequence: item.sequence,
					turn: {
						...item.turn,
						idempotency_key: updated.idempotency_key ?? item.turn.idempotency_key,
						message: updated.message,
						created_at: updated.created_at ?? item.turn.created_at,
						status: updated.status,
						response: updated.response ? {
							...updated.response,
						} : item.turn.response,
					},
				}
				if (isNearBottomRef.current) shouldScrollBottomRef.current = true
				reconcileAttempt(mergeIntoTimeline([refreshedItem]))
			} catch (error) {
				if (!controller.signal.aborted && isScopeCurrent()) markPollingAuthError(error)
			} finally {
				releaseController(controller)
				pendingHistoryInFlightRef.current.delete(item.sequence)
			}
		}
	}, [companyId, createController, isPollingPaused, isScopeCurrent, markPollingAuthError, mergeIntoTimeline, reconcileAttempt, releaseController])
	useEffect(() => {
		refreshPendingTurnsRef.current = () => { void refreshPendingTurns() }
	}, [refreshPendingTurns])
	const hasPendingHistoryRefresh = timelineItems.some(item => item.kind === 'turn' && item.turn.status === 'pending')

	useEffect(() => {
		if (!conversationId || isPollingPaused || isInnCompany || !hasPendingHistoryRefresh) return
		refreshPendingTurnsRef.current()
		const timer = window.setInterval(() => refreshPendingTurnsRef.current(), PENDING_POLL_MS)
		return () => window.clearInterval(timer)
	}, [conversationId, hasPendingHistoryRefresh, isInnCompany, isPollingPaused])

	const handleLoadOlder = async () => {
		const currentConversation = conversationIdRef.current
		const cursor = previousCursorRef.current
		const container = scrollContainerRef.current
		if (!currentConversation || !cursor || beforeInFlightRef.current || initialControllerRef.current || !container || isLoadingOlder) return
		const initRequestId = initRequestRef.current
		container.scrollTo({ top: container.scrollTop, behavior: 'instant' })
		const viewportTop = container.getBoundingClientRect().top
		const entry = Array.from(container.querySelectorAll<HTMLElement>('[data-timeline-entry]'))
			.find(element => element.getBoundingClientRect().bottom > viewportTop)
		const restore = entry ? { entry, top: entry.getBoundingClientRect().top } : null
		beforeInFlightRef.current = true
		setIsLoadingOlder(true)
		const controller = createController()
		try {
			const page = await fetchConversationTimeline(currentConversation, companyId, { before: cursor }, controller.signal)
			if (!isScopeCurrent() || controller.signal.aborted || initRequestId !== initRequestRef.current) {
				scrollRestoreRef.current = null
				return
			}
			scrollRestoreRef.current = restore
			shouldScrollBottomRef.current = false
			reconcileAttempt(mergeIntoTimeline(page.items))
			previousCursorRef.current = page.previousCursor
			setPreviousCursor(page.previousCursor)
		} catch (error) {
			scrollRestoreRef.current = null
			if (!controller.signal.aborted && isScopeCurrent()) {
				markPollingAuthError(error)
				if (getErrorInfo(error).status === 400) void initializeTimeline(true)
				else setTimelineNotice(getErrorInfo(error).status === 404
					? 'Диалог или компания больше недоступны.'
					: 'Не удалось загрузить более ранние сообщения. Загруженная лента сохранена.')
			}
		} finally {
			releaseController(controller)
			beforeInFlightRef.current = false
			setIsLoadingOlder(false)
		}
	}

	useLayoutEffect(() => {
		const container = scrollContainerRef.current
		if (!container) return
		if (scrollRestoreRef.current) {
			const restore = scrollRestoreRef.current
			const restorePosition = () => {
				if (scrollContainerRef.current !== container || !container.contains(restore.entry)) return
				const delta = restore.entry.getBoundingClientRect().top - restore.top
				container.scrollTo({ top: container.scrollTop + delta, behavior: 'instant' })
			}
			scrollRestoreRef.current = null
			restorePosition()
			// The browser may apply its own scroll anchoring after React's layout effect.
			requestAnimationFrame(restorePosition)
			return
		}
		if (shouldScrollBottomRef.current && !isLoadingChat) {
			container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
			shouldScrollBottomRef.current = false
		}
	}, [timelineItems, pendingAttempt, analyticsContext, isGenerating, isLoadingChat])

	const visibleItems = useMemo(() => {
		const serverKeys = new Set(timelineItems.flatMap(item => item.kind === 'turn' ? [item.turn.idempotency_key] : []))
		const merged = timelineItems.map(item => {
			if (item.kind !== 'turn' || pendingAttempt?.submission.idempotencyKey !== item.turn.idempotency_key) return item
			if (pendingAttempt.status === 'completed' && pendingAttempt.response) {
				return {
					...item,
					turn: {
						...item.turn,
						status: 'completed' as const,
						response: item.turn.response ? {
							...item.turn.response,
							changes: item.turn.response.changes ?? pendingAttempt.response.changes,
						} : pendingAttempt.response,
					},
				}
			}
			if (pendingAttempt.status === 'outcome_unknown' && item.turn.status !== 'completed') {
				return { ...item, turn: { ...item.turn, status: 'outcome_unknown' as const } }
			}
			return item
		})
		if (pendingAttempt && !serverKeys.has(pendingAttempt.submission.idempotencyKey)) {
			merged.push({
				kind: 'turn',
				sequence: Number.MAX_SAFE_INTEGER,
				turn: {
					idempotency_key: pendingAttempt.submission.idempotencyKey,
					message: pendingAttempt.submission.message,
					created_at: pendingAttempt.createdAt,
					status: pendingAttempt.status === 'completed' ? 'completed' :
						pendingAttempt.status === 'outcome_unknown' ? 'outcome_unknown' : 'pending',
					response: pendingAttempt.response,
				},
			})
		}
		return merged.sort((a, b) => a.sequence - b.sequence)
	}, [pendingAttempt, timelineItems])

	const handleStreamComplete = (msgId: string) => {
		setStreamingReplyIds(previous => {
			const next = new Set(previous)
			next.delete(msgId)
			return next
		})
	}

	const handleSendMessage = (event?: React.FormEvent) => {
		event?.preventDefault()
		const trimmed = inputValue.trim()
		if (!trimmed || isGenerating || isLoadingChat || hasPendingTurn) return
		setInputValue('')
		submitQuestion(trimmed)
	}

	const handleSuggestion = (text: string) => {
		if (!isGenerating && !isLoadingChat && !hasPendingTurn) submitQuestion(text)
	}

	const retryAttempt = () => {
		if (!pendingAttempt || isGenerating || !['delivery_error', 'timed_out', 'outcome_unknown'].includes(pendingAttempt.status)) return
		void executeAttempt({ ...pendingAttempt, status: 'sending', errorMessage: undefined })
	}

	const hasPendingTurn = timelineItems.some(item => item.kind === 'turn' && item.turn.status === 'pending')
	// Кнопки над полем ввода: на ходу удобнее нажать, чем набирать. Черновик ждёт подтверждения — «Применить» и «Отмена»
	// (ML заканчивает такой ответ просьбой ответить «применить»), в разговоре о новости — вопросы о ней, иначе — общие.
	const lastReply = [...visibleItems].reverse().find(item => item.kind === 'turn' && item.turn.response)
	const lastReplyText = lastReply?.kind === 'turn' ? lastReply.turn.response?.content ?? '' : ''
	const quickReplies = /«применить»/.test(lastReplyText)
		? ['Применить', 'Отмена']
		: contextFeedItemId
			? ['Что мне сделать?', 'Объясни проще', 'Это точно касается меня?']
			: ['Что главное сегодня?', 'Что мне сделать?', 'Что ты умеешь?']
	const onChatScroll = () => {
		const container = scrollContainerRef.current
		if (container) isNearBottomRef.current = container.scrollHeight - container.scrollTop - container.clientHeight < 100
	}

	// Компания добавлена по ИНН: транзакционных данных нет — сохраняем прежнюю проверку доступа.
	if (isInnCompany) {
		return (
			<div className='bg-[#F2F3F5]'>
				<div className='mx-auto flex flex-col gap-5'>
					<div className='bg-white rounded-2xl text-center border border-neutral-100 flex flex-col items-center justify-center min-h-[70vh]'>
						<div className='w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mb-4'>
							<span className='text-2xl'>🛠️</span>
						</div>
						<h3 className='text-lg font-semibold text-[#222224] mb-2'>Око AI в разработке</h3>
						<p className='text-sm text-neutral-500 max-w-sm'>
							Эта компания была добавлена по ИНН. Для ответов ИИ с учётом вашего бизнеса пока недостаточно транзакционных данных — функционал находится в разработке.
						</p>
					</div>
				</div>
			</div>
		)
	}

	return (
		<div className='bg-[#F2F3F5]'>
			<div className='max-w-5xl mx-auto'>
				<div className='ai-chat-container'>
					<div className='chat-header px-4 sm:px-6'>
						<div className='flex items-center gap-3'>
							<h1 className='text-2xl font-semibold text-[#222224]'>Око AI</h1>
						</div>
						<img src={okoLogoRed} alt='Око AI' className='w-7 h-7 object-contain' />
					</div>
					<div className='chat-scroll px-4 sm:px-6' ref={scrollContainerRef} onScroll={onChatScroll}>
						{isLoadingChat ? (
							<div role='status' className='flex h-full min-h-[45vh] flex-col items-center justify-center gap-3 text-neutral-400'>
								<div className='h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-[#222224]' />
								<span className='text-sm'>Загружаем ленту...</span>
							</div>
						) : initialError && timelineItems.length === 0 ? (
							<div className='flex h-full min-h-[45vh] flex-col items-center justify-center gap-3 px-4 text-center' role='alert'>
								<p className='text-sm text-neutral-600'>{initialError}</p>
								<button type='button' onClick={() => void initializeTimeline(true)} className='citation-pill cursor-pointer'>Повторить загрузку</button>
							</div>
						) : (
							<div className='flex flex-col gap-5'>
								{initialError && (
									<div role='alert' className='flex flex-wrap items-center justify-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800'>
										<span>{initialError} Загруженные сообщения сохранены.</span>
										<button type='button' onClick={() => void initializeTimeline(true)} className='font-medium underline underline-offset-2'>Повторить</button>
									</div>
								)}
								{previousCursor && (
									<button type='button' disabled={isLoadingOlder} onClick={() => void handleLoadOlder()} className='self-center citation-pill cursor-pointer disabled:opacity-50'>
										{isLoadingOlder ? 'Загружаем более ранние сообщения…' : 'Показать более ранние сообщения'}
									</button>
								)}
								{contextFeedItemId && (
									<div className='rounded-2xl border border-neutral-100 bg-[#F8F8F8] px-4 py-3 text-sm text-neutral-600'>
										<div className='mb-1 text-xs font-medium uppercase tracking-wide text-neutral-400'>Контекст новости</div>
										{title || 'Новость передана в запросе'}
									</div>
								)}
								{fromAnalytics && (
									<>
										<ChatMessageItem message={{ id: 'analytics_question', role: 'user', content: 'Расскажи об аналитике за период' }} />
										<section aria-label='Сводка аналитики' className='rounded-2xl border border-neutral-100 bg-[#F8F8F8] p-4 text-[#222224]'>
											<div className='mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400'>Контекст аналитики · {period}</div>
											{analyticsContext ? (
												<>
													<p className='whitespace-pre-line text-[15px] leading-relaxed'>{analyticsContext.content}</p>
												{analyticsContext.citations.length > 0 && (
													<div className='mt-3 flex items-center gap-1 text-xs text-neutral-500'>Источники: <SourceBadgeGroup sources={analyticsContext.citations} /></div>
												)}
													{analyticsContext.suggestions.length > 0 && (
														<div className='mt-3 flex flex-wrap gap-2'>
															{analyticsContext.suggestions.map(suggestion => <button key={suggestion} type='button' onClick={() => handleSuggestion(suggestion)} className='citation-pill cursor-pointer'>{suggestion}</button>)}
														</div>
														)}
												</>
											) : analyticsError ? <p role='status' className='text-sm text-amber-700'>{analyticsError}</p> : <p role='status' className='text-sm text-neutral-400'>Готовим сводку…</p>}
										</section>
									</>
								)}
								{!fromAnalytics && !contextFeedItemId && (
									<div className={`flex flex-col items-center justify-center px-4 text-center${visibleItems.length === 0 ? ' min-h-[35vh]' : ''}`}>
										<p className='mb-1.5 text-base font-medium text-[#222224]'>Чем могу помочь?</p>
										<p className='max-w-md text-sm text-neutral-400'>{INITIAL_GREETING}</p>
									</div>
								)}
								{visibleItems.map(item => {
									if (item.kind === 'digest') {
										return <AiDigestBlock key={`digest_${item.digest.messageId}`} digest={item.digest} animate={animatedDigestIds.has(item.digest.messageId)} />
									}
									const turn = item.turn
									const attempt = pendingAttempt?.submission.idempotencyKey === turn.idempotency_key ? pendingAttempt : null
									const response = turn.response
									return (
										<div key={`turn_${turn.idempotency_key}`} data-timeline-entry className='flex flex-col gap-3'>
											<ChatMessageItem message={{ id: `question_${turn.idempotency_key}`, role: 'user', content: turn.message }} />
											{response ? (
												<ChatMessageItem
													message={{
														id: response.replyId,
														role: 'assistant',
														content: response.content,
												citations: response.citations,
														trace: response.trace,
														changes: response.changes,
														isStreaming: streamingReplyIds.has(response.replyId),
													}}
													onStreamComplete={handleStreamComplete}
													onSuggestion={handleSuggestion}
												/>
											) : turn.status === 'outcome_unknown' ? (
												<div role='alert' className='self-start max-w-[92%] space-y-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
													<p>{attempt?.errorMessage || 'Исход запроса неизвестен. Ответ не сформирован.'}</p>
													{attempt && <button type='button' disabled={isGenerating} onClick={retryAttempt} className='font-medium underline underline-offset-2 disabled:opacity-50'>Повторить тот же запрос</button>}
												</div>
									) : attempt && ['delivery_error', 'timed_out', 'rejected'].includes(attempt.status) && (turn.status !== 'pending' || item.sequence === Number.MAX_SAFE_INTEGER) ? (
												<div role='alert' className='self-start max-w-[92%] space-y-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
													<p>{attempt.errorMessage || (attempt.status === 'outcome_unknown' ? 'Исход запроса неизвестен.' : 'Доставка запроса не подтверждена.')}</p>
											{attempt.status !== 'rejected' && <button type='button' disabled={isGenerating} onClick={retryAttempt} className='font-medium underline underline-offset-2 disabled:opacity-50'>Повторить тот же запрос</button>}
												</div>
											) : (
												<div role='status' className='self-start flex items-center gap-2 py-1 text-sm text-neutral-500'>
													<span className='h-2 w-2 animate-pulse rounded-full bg-[#EF3124]' />Око AI готовит ответ…
												</div>
											)}
										</div>
									)
								})}
								{timelineNotice && <p role='status' className='text-center text-xs text-neutral-500'>{timelineNotice}</p>}
								{isGenerating && (
									<div className='flex items-center gap-2.5 py-2 text-[15px] font-medium text-[#222224]'>
										<motion.span animate={{ scale: [1, 1.35, 1] }} transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }} className='w-2 h-2 rounded-full bg-[#222224] inline-block shrink-0' />
										<span>Смотрю новости и рассчитываю показатели...</span>
									</div>
								)}
							</div>
						)}
					</div>
					<div className='shrink-0'>
						{!isLoadingChat && conversationId && (
							<div className='mb-2 flex flex-wrap gap-2 px-4 sm:px-6' aria-label='Быстрые ответы'>
								{quickReplies.map(text => (
									<button key={text} type='button' disabled={isGenerating || hasPendingTurn} onClick={() => handleSuggestion(text)} className='citation-pill cursor-pointer disabled:opacity-50'>
										{text}
									</button>
								))}
							</div>
						)}
						<form onSubmit={handleSendMessage} className='ai-input-wrapper'>
							<input
								type='text'
								value={inputValue}
								onChange={event => setInputValue(event.target.value)}
								placeholder='Спросите Око'
								disabled={isLoadingChat || isGenerating || hasPendingTurn || !conversationId}
								className='w-full bg-transparent text-[15px] text-[#222224] placeholder:text-neutral-500 outline-none disabled:opacity-50'
							/>
							<button type='submit' disabled={!inputValue.trim() || isGenerating || isLoadingChat || hasPendingTurn || !conversationId} className='w-8 h-8 rounded-full bg-[#E5E7EB] text-[#222224] inline-flex items-center justify-center hover:bg-neutral-300 transition-colors cursor-pointer disabled:opacity-50 shrink-0'>
								<ArrowUp className='w-4 h-4' />
							</button>
						</form>
						<div className='mt-2.5 text-center text-xs text-neutral-400 leading-tight'>
							<div className='flex flex-wrap items-center justify-center gap-x-1'>
								<span>Око AI работает на основе</span><AiAboutModal /><span>и</span><AiWarningModal />
							</div>
							<p>Не является индивидуальной финансовой рекомендацией</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

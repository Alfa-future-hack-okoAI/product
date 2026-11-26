import { useState, useEffect, useRef } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Menu, ArrowUp } from 'feather-icons-react'
import type { AiDigestResponse, ChatMessage } from '@/types/ai'
import type { TimePeriod } from '@/types/news'
import {
	fetchAiDigest,
	fetchAnalyticsReport,
} from '@/services/aiService'
import { chatCitations, fetchChatHistory, fetchCurrentChatCard, sendChatMessage, syncChatChanges, type ChatCard } from '@/services/chatService'
import { getSavedActiveCompanyId, isSavedCompanyAddedByInn } from '@/services/profileService'
import { AiDigestBlock } from '@/components/ai-chat/AiDigestBlock'
import { ChatMessageItem } from '@/components/ai-chat/ChatMessageItem'
import { AiAboutModal } from '@/components/modals/AiAboutModal'
import { AiWarningModal } from '@/components/modals/AiWarningModal'
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@/components/ui/hover-card'
import okoLogoRed from '@/assets/oko-logo-ai.svg'

const NEWS_QUESTION = 'Что эта новость значит для моей компании и что делать?'

// Как пришли в чат:
// /ai                                — дайджест из Business Impact и история Insight
// /ai?contextFeedItemId=<id>         — «ai ↗» у новости: сразу вопрос про неё
// /ai?from=analytics&period=7d       — «обсудить с ии» на аналитике: сводка текстом и вопросы для начала
export const AiChatPage = () => {
	const companyId = getSavedActiveCompanyId()
	const { search } = useLocation()
	if (!companyId) return <Navigate to='/profile' replace />
	return <AiChat key={`${companyId}:${search}`} companyId={companyId} />
}

const AiChat = ({ companyId }: { companyId: string }) => {
	const isInnCompany = isSavedCompanyAddedByInn()
	const [searchParams] = useSearchParams()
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
	const requestId = searchParams.get('requestId') ?? undefined
	const newsQuestion = title ? `Что новость «${title}» значит для моей компании и что делать?` : NEWS_QUESTION

	const scrollContainerRef = useRef<HTMLDivElement>(null)

	const [digest, setDigest] = useState<AiDigestResponse | null>(null)
	const [messages, setMessages] = useState<ChatMessage[]>([])
	const [inputValue, setInputValue] = useState('')
	const [isLoadingChat, setIsLoadingChat] = useState(!isInnCompany)
	const [isGenerating, setIsGenerating] = useState(false)
	const messagesEndRef = useRef<HTMLDivElement>(null)

	// Автоскролл контейнера вниз при добавлении сообщений или смене статуса генерации
	useEffect(() => {
		const container = scrollContainerRef.current
		if (container && !isLoadingChat) {
			// Прокручиваем контейнер в самый низ
			container.scrollTo({
				top: container.scrollHeight,
				behavior: 'smooth',
			})
		}
	}, [messages.length, isGenerating, isLoadingChat])

	// Отключаем анимацию печати у сообщения после того, как оно один раз напечаталось
	const handleStreamComplete = (msgId: string) => {
		setMessages(prev =>
			prev.map(m => (m.id === msgId ? { ...m, isStreaming: false } : m)),
		)
	}

	const addError = (text: string) =>
		setMessages(prev => [
			...prev,
			{ id: `error_${Date.now()}`, role: 'assistant', content: text },
		])

	// ответ ИИ на уже показанный вопрос: состояние меняется только после ответа сети
	const answer = async (text: string, priorMessages: ChatMessage[]) => {
		try {
			const history = priorMessages.filter(message => !/^(error|unknown)_/.test(message.id))
			const reply = await sendChatMessage(companyId, text, history, card.current, contextFeedItemId)
			setMessages(prev => [
				...prev,
				{
					id: reply.replyId,
					role: 'assistant',
					content: reply.content,
					citations: chatCitations(reply.citations),
					trace: reply.trace,
					changes: reply.changes,
					isStreaming: true,
				},
			])
			try {
				card.current = await syncChatChanges(companyId, reply, card.current)
			} catch {
				addError('Изменение принято. Новая версия аналитики пока не появилась в Business Impact.')
			}
		} catch (error) {
			addError(error instanceof Error && error.message.startsWith('Исход запроса')
				? error.message : 'Око AI сейчас не ответил. Попробуйте ещё раз через минуту.')
		} finally {
			setIsGenerating(false)
		}
	}

	const ask = (text: string) => {
		setMessages(prev => [
			...prev,
			{ id: `user_${Date.now()}`, role: 'user', content: text },
		])
		setIsGenerating(true)
		void answer(text, messages)
	}

	// При повторном открытии новости используем сохранённый ответ Insight.
	useEffect(() => {
		if (isInnCompany) return
		let cancelled = false
		void fetchChatHistory(companyId).then(async turns => {
			if (cancelled) return
			if (card.current && turns.some(turn => turn.card_id === cardId && turn.response?.changes?.rebuilt)) {
				const current = await fetchCurrentChatCard(card.current.id).catch(() => undefined)
				if (cancelled) return
				if (current) card.current = current
			}
			const history: ChatMessage[] = []
			for (const turn of turns) {
				history.push({ id: `turn_${turn.sequence}`, role: 'user', content: turn.message })
				if (turn.response) history.push({ id: turn.response.replyId, role: 'assistant', content: turn.response.content,
					citations: chatCitations(turn.response.citations), trace: turn.response.trace, changes: turn.response.changes })
				else if (turn.status === 'outcome_unknown') history.push({ id: `unknown_${turn.sequence}`, role: 'assistant',
					content: 'Исход запроса неизвестен.' })
			}
			setMessages(history)
			if (contextFeedItemId) {
				const asked = turns.some(turn => turn.message === newsQuestion && (turn.card_id ?? null) === cardId)
				if (!asked) {
					setMessages([...history, { id: 'user_news', role: 'user', content: newsQuestion }])
					setIsGenerating(true)
					setIsLoadingChat(false)
					await answer(newsQuestion, history)
				}
			} else if (fromAnalytics) {
				setMessages([...history, { id: 'user_analytics', role: 'user', content: 'Расскажи об аналитике за период' }])
				setIsGenerating(true)
				setIsLoadingChat(false)
				try {
					const report = await fetchAnalyticsReport(companyId, period, requestId)
					if (!cancelled) setMessages(prev => [...prev, {
						id: 'analytics_report', role: 'assistant', ...report, isStreaming: true,
					}])
				} finally {
					if (!cancelled) setIsGenerating(false)
				}
			} else {
				const freshDigest = await fetchAiDigest(companyId)
				if (!cancelled) setDigest(freshDigest)
			}
		}).catch(() => {
			if (!cancelled) addError('Не удалось загрузить диалог или аналитику. Попробуйте ещё раз.')
		}).finally(() => { if (!cancelled) setIsLoadingChat(false) })
		return () => { cancelled = true }
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	const handleSendMessage = async (e?: React.FormEvent) => {
		e?.preventDefault()
		const trimmed = inputValue.trim()
		if (!trimmed || isGenerating || isLoadingChat) return
		setInputValue('')
		ask(trimmed)
	}

	const handleSuggestion = (text: string) => {
		if (!isGenerating && !isLoadingChat) ask(text)
	}

	// Компания добавлена по ИНН: транзакционных данных нет — чат, как и аналитика, в разработке
	if (isInnCompany) {
		return (
			<div className='bg-[#F2F3F5]'>
				<div className='mx-auto flex flex-col gap-5'>
					<div className='bg-white rounded-2xl text-center border border-neutral-100 flex flex-col items-center justify-center min-h-[70vh]'>
						<div className='w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mb-4'>
							<span className='text-2xl'>🛠️</span>
						</div>
						<h3 className='text-lg font-semibold text-[#222224] mb-2'>
							Око AI в разработке
						</h3>
						<p className='text-sm text-neutral-500 max-w-sm'>
							Эта компания была добавлена по ИНН. Для ответов ИИ с учётом вашего
							бизнеса пока недостаточно транзакционных данных — функционал
							находится в разработке.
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
					{/* 1. Фиксированная шапка внутри окна чата */}
					<div className='chat-header px-4 sm:px-6'>
						<div className='flex items-center gap-3'>
							{/* История диалогов пока не сделана: кнопка остаётся, по наведению — подсказка */}
							<HoverCard openDelay={100} closeDelay={100}>
								<HoverCardTrigger asChild>
									<button
										type='button'
									className='p-1.5 mb-1 -ml-1.5 rounded-full text-[#222224] hover:bg-neutral-100 transition-colors cursor-default'
										aria-label='Меню чата: функционал в разработке'
									>
										<Menu className='w-5 h-5' />
									</button>
								</HoverCardTrigger>
								<HoverCardContent
									side='bottom'
									align='start'
									sideOffset={6}
									className='w-auto px-3 py-2 rounded-2xl bg-white border border-neutral-200/90 shadow-xl text-xs text-[#222224]'
								>
									Меню и настройки чата находятся в разработке
								</HoverCardContent>
							</HoverCard>
							<h1 className='text-2xl font-semibold text-[#222224]'>Око AI</h1>
						</div>

						<img
							src={okoLogoRed}
							alt='Око AI'
							className='w-7 h-7 object-contain'
						/>
					</div>
					{/* 2. Прокручиваемая область: Дайджест + бесконечный список сообщений */}
					<div className='chat-scroll px-4 sm:px-6' ref={scrollContainerRef}>
						{isLoadingChat ? (
							<div role='status' className='flex h-full min-h-[45vh] flex-col items-center justify-center gap-3 text-neutral-400'>
								<div className='h-6 w-6 animate-spin rounded-full border-2 border-neutral-200 border-t-[#222224]' />
								<span className='text-sm'>Загружаем чат...</span>
							</div>
						) : !digest && messages.length === 0 && !isGenerating ? (
							<div className='flex h-full min-h-[45vh] flex-col items-center justify-center px-4 text-center'>
								<p className='mb-1.5 text-base font-medium text-[#222224]'>Чем могу помочь?</p>
								<p className='max-w-md text-sm text-neutral-400'>
									Задайте вопрос о новостях, ключевой ставке, курсе валют или
									влиянии событий на вашу компанию — отвечу со ссылками на источники.
								</p>
							</div>
						) : (
							<>
								{digest && <AiDigestBlock digest={digest} />}

								<div className='flex flex-col gap-5'>
									{messages.map(msg => (
										<ChatMessageItem
											key={msg.id}
											message={msg}
											onStreamComplete={handleStreamComplete}
											onSuggestion={handleSuggestion}
										/>
									))}

									{isGenerating && (
										<div className='flex items-center gap-2.5 py-2 text-[15px] font-medium text-[#222224]'>
											<motion.span
												animate={{ scale: [1, 1.35, 1] }}
												transition={{
													duration: 1.4,
													repeat: Infinity,
													ease: 'easeInOut',
												}}
												className='w-2 h-2 rounded-full bg-[#222224] inline-block shrink-0'
											/>
											<span>Смотрю новости и рассчитываю показатели...</span>
										</div>
									)}
									<div ref={messagesEndRef} />
								</div>
							</>
						)}
					</div>

					{/* 3. Фиксированный низ: Инпут и дисклеймер */}
					<div className='shrink-0'>
						<form onSubmit={handleSendMessage} className='ai-input-wrapper'>
							<input
								type='text'
								value={inputValue}
								onChange={e => setInputValue(e.target.value)}
								placeholder='Спросите Око'
								className='w-full bg-transparent text-[15px] text-[#222224] placeholder:text-neutral-500 outline-none'
							/>
							<button
								type='submit'
								disabled={!inputValue.trim() || isGenerating || isLoadingChat}
								className='w-8 h-8 rounded-full bg-[#E5E7EB] text-[#222224] inline-flex items-center justify-center hover:bg-neutral-300 transition-colors cursor-pointer disabled:opacity-50 shrink-0'
							>
								<ArrowUp className='w-4 h-4' />
							</button>
						</form>

						<div className='mt-2.5 text-center text-xs text-neutral-400 leading-tight'>
							<div className='flex flex-wrap items-center justify-center gap-x-1'>
								<span>Око AI работает на основе</span>
								<AiAboutModal />
								<span>и</span>
								<AiWarningModal />
							</div>
							<p>Не является индивидуальной финансовой рекомендацией</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

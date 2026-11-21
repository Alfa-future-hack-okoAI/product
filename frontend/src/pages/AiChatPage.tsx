import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChatWindow } from '@/components/ai-chat/ChatWindow'
import type { ChatMessage } from '@/components/ai-chat/MessageBubble'
import { fetchChatHistory, sendChatMessage, type ChatCard } from '@/services/chatService'
import { prepareUpdatedCompany, refreshPresentation } from '@/services/preparationService'
import { BI_API, apiClient } from '@/services/apiClient'
import { mlContext } from '@/services/session'

// Чат «Око AI». Переход из ленты по кнопке «ai ↗» приносит в адресе
// contextFeedItemId и заголовок новости: первый вопрос по ней задаётся сам.
export const AiChatPage = () => {
	const [params] = useSearchParams()
	const [messages, setMessages] = useState<ChatMessage[]>([])
	const [isSending, setIsSending] = useState(false)
	const newsId = params.get('newsId')
	const contextTitle = params.get('title')
	const cardId = params.get('cardId')
	const revision = Number(params.get('revision'))
	const contextVersion = params.get('contextVersion') ?? undefined
	const card = useRef<ChatCard | undefined>(cardId && revision > 0 ? { id: cardId, revision, contextVersion } : undefined)
	const started = useRef(false)

	const send = async (text: string) => {
		const ctx = mlContext()
		if (!ctx) return
		setMessages(m => [...m, { id: crypto.randomUUID(), author: 'user', text }])
		setIsSending(true)
		try {
			const reply = await sendChatMessage(ctx, text, card.current)
			setMessages(m => [
				...m,
				{ id: reply.replyId, author: 'assistant', reply },
			])
			if (reply.profile || reply.card || reply.company) {
				try {
					if (reply.company) await prepareUpdatedCompany(ctx.companyId)
					if (reply.company || reply.presentation_sync !== 'synced') await refreshPresentation(ctx.companyId)
					if (card.current && (reply.card || reply.company)) {
						const { data } = await apiClient.get<{ revision: number; context_version: string }>(
							`${BI_API}/cards/${encodeURIComponent(card.current.id)}`,
						)
						card.current = { id: card.current.id, revision: data.revision, contextVersion: data.context_version }
					}
				} catch {
					setMessages(m => [...m, { id: crypto.randomUUID(), author: 'error',
						text: 'Изменение принято. Новая версия аналитики пока не появилась в Business Impact.' }])
				}
			}
		} catch (error) {
			setMessages(m => [
				...m,
				{
					id: crypto.randomUUID(),
					author: 'error',
					text: error instanceof Error && error.message.startsWith('Исход запроса')
						? error.message : 'Око AI не ответил. Проверьте актуальность карточки и попробуйте ещё раз.',
				},
			])
		} finally {
			setIsSending(false)
		}
	}

	useEffect(() => {
		const ctx = mlContext()
		if (!ctx) return
		let cancelled = false
		const question = contextTitle
			? `Что новость «${contextTitle}» значит для моей компании и что сделать?`
			: 'Что эта новость значит для моей компании и что сделать?'
		void fetchChatHistory(ctx).then(turns => {
			if (cancelled) return
			const messages: ChatMessage[] = []
			for (const turn of turns) {
				messages.push({ id: `turn-${turn.sequence}`, author: 'user', text: turn.message })
				if (turn.response) messages.push({ id: turn.response.replyId, author: 'assistant', reply: turn.response })
				else if (turn.status === 'outcome_unknown') messages.push({ id: `unknown-${turn.sequence}`,
					author: 'error', text: 'Исход запроса неизвестен.' })
			}
			setMessages(messages)
			if (newsId && !started.current && !turns.some(turn => turn.message === question && (turn.card_id ?? null) === cardId)) {
				started.current = true
				void send(question)
			}
		}).catch(() => {
			if (!cancelled) setMessages([{ id: 'history-error', author: 'error', text: 'Не удалось загрузить историю диалога.' }])
		})
		return () => { cancelled = true }
		// eslint-disable-next-line react-hooks/exhaustive-deps -- загрузка истории при открытии чата
	}, [])

	return (
		<div className='summary-section max-w-5xl mx-auto'>
			<h2 className='text-lg font-bold mb-1'>Око AI</h2>
			<p className='text-sm text-neutral-500 mb-4'>
				Ответы — со ссылками на новости и аналитику Альфа-Банка. Нажмите на
				источник, чтобы увидеть цитату.
			</p>
			<ChatWindow messages={messages} isSending={isSending} onSend={send} />
		</div>
	)
}

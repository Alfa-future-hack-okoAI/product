import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChatWindow } from '@/components/ai-chat/ChatWindow'
import type { ChatMessage } from '@/components/ai-chat/MessageBubble'
import { sendChatMessage } from '@/services/chatService'
import { activeCompany } from '@/services/session'

// Чат «Око AI». Переход из ленты по кнопке «ai ↗» приносит в адресе
// contextFeedItemId и заголовок новости: первый вопрос по ней задаётся сам.
export const AiChatPage = () => {
	const [params] = useSearchParams()
	const [messages, setMessages] = useState<ChatMessage[]>([])
	const [isSending, setIsSending] = useState(false)
	const contextFeedItemId = params.get('contextFeedItemId') ?? undefined
	const contextTitle = params.get('title')
	const started = useRef(false)

	const send = async (text: string) => {
		const company = activeCompany()
		if (!company) return
		setMessages(m => [...m, { id: crypto.randomUUID(), author: 'user', text }])
		setIsSending(true)
		try {
			const reply = await sendChatMessage({
				companyId: company.externalId,
				role: company.role,
				message: text,
				contextFeedItemId,
			})
			setMessages(m => [...m, { id: reply.replyId, author: 'assistant', reply }])
		} catch {
			setMessages(m => [
				...m,
				{ id: crypto.randomUUID(), author: 'error', text: 'ML-сервис не ответил. Попробуйте ещё раз.' },
			])
		} finally {
			setIsSending(false)
		}
	}

	useEffect(() => {
		// StrictMode вызывает эффект дважды — вопрос по новости отправляем один раз
		if (started.current || !contextFeedItemId) return
		started.current = true
		void send(
			contextTitle
				? `Что новость «${contextTitle}» значит для моей компании и что сделать?`
				: 'Что эта новость значит для моей компании и что сделать?',
		)
		// eslint-disable-next-line react-hooks/exhaustive-deps -- только при открытии страницы
	}, [])

	return (
		<div className='summary-section max-w-5xl mx-auto'>
			<h2 className='text-lg font-bold mb-1'>Око AI</h2>
			<p className='text-sm text-neutral-500 mb-4'>
				Ответы — со ссылками на новости и аналитику Альфа-Банка. Нажмите на источник,
				чтобы увидеть цитату.
			</p>
			<ChatWindow messages={messages} isSending={isSending} onSend={send} />
		</div>
	)
}

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MessageBubble, type ChatMessage } from './MessageBubble'

interface ChatWindowProps {
	messages: ChatMessage[]
	isSending: boolean
	onSend: (text: string) => void
}

export const ChatWindow = ({
	messages,
	isSending,
	onSend,
}: ChatWindowProps) => {
	const [text, setText] = useState('')
	const endRef = useRef<HTMLDivElement>(null)

	useEffect(() => {
		endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
	}, [messages, isSending])

	const handleSubmit = (e: FormEvent) => {
		e.preventDefault()
		const t = text.trim()
		if (!t || isSending) return
		onSend(t)
		setText('')
	}

	return (
		<div className='flex flex-col gap-4'>
			<div className='flex flex-col gap-3 min-h-[320px]'>
				{messages.map(m => (
					<MessageBubble key={m.id} message={m} />
				))}
				{isSending && (
					<div className='self-start text-sm text-neutral-400 animate-pulse'>
						Око смотрит новости и аналитику Альфа-Банка…
					</div>
				)}
				<div ref={endRef} />
			</div>
			<form onSubmit={handleSubmit} className='flex gap-2'>
				<input
					value={text}
					onChange={e => setText(e.target.value)}
					placeholder='Спросите о новости, ставке, курсе — или уточните данные о компании'
					className='input-styles rounded-xl flex-1 px-3 py-2 text-sm'
				/>
				<button
					type='submit'
					disabled={isSending || !text.trim()}
					className='button-filled rounded-xl px-4 text-sm disabled:opacity-50'
				>
					Отправить
				</button>
			</form>
		</div>
	)
}

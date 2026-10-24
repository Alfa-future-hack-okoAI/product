import { useState } from 'react'
import type { ChatReply } from '@/services/chatService'
import { cn } from '@/lib/utils'
import { SourceTag } from './SourceTag'

export type ChatMessage =
	| { id: string; author: 'user'; text: string }
	| { id: string; author: 'assistant'; reply: ChatReply }
	| { id: string; author: 'error'; text: string }

export const MessageBubble = ({ message }: { message: ChatMessage }) => {
	const [showTrace, setShowTrace] = useState(false)

	if (message.author !== 'assistant') {
		return (
			<div
				className={cn(
					'max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
					message.author === 'user'
						? 'self-end bg-[#EF3124]/10 text-[#222224]'
						: 'self-start bg-[#FFF0EF] text-[#EF3124]',
				)}
			>
				{message.text}
			</div>
		)
	}

	const { reply } = message
	return (
		<div className='self-start max-w-[90%] flex flex-col gap-2'>
			<div className='rounded-2xl px-4 py-3 bg-[#F5F5F5] text-sm leading-relaxed whitespace-pre-line'>
				{reply.content}
			</div>
			{reply.citations.length > 0 && (
				<div className='flex flex-col gap-1.5'>
					{reply.citations.map(c => (
						<SourceTag key={c.id} citation={c} />
					))}
				</div>
			)}
			{/* Трассировка: какие шаги сделал агент и какой моделью */}
			<button
				type='button'
				onClick={() => setShowTrace(p => !p)}
				className='self-start text-xs text-neutral-400 hover:text-neutral-700 cursor-pointer'
			>
				{showTrace ? 'скрыть ход рассуждения' : 'как получен ответ'}
			</button>
			{showTrace && (
				<ul className='list-disc pl-5 text-xs text-neutral-500 space-y-0.5'>
					{reply.trace.executedSteps.map((s, i) => (
						<li key={i}>{s}</li>
					))}
				</ul>
			)}
			{reply.disclaimer && (
				<p className='text-[11px] text-neutral-400'>{reply.disclaimer}</p>
			)}
		</div>
	)
}

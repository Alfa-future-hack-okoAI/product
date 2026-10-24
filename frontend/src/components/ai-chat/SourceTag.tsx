import { useState } from 'react'
import type { ChatCitation } from '@/services/chatService'
import { cn } from '@/lib/utils'

// Источник ответа: метка из текста ([B6]) + название. Нажатие раскрывает
// дословную цитату — по ней видно, на чём держится утверждение.
export const SourceTag = ({ citation }: { citation: ChatCitation }) => {
	const [open, setOpen] = useState(false)
	return (
		<div
			className={cn(
				'rounded-xl border px-3 py-2 text-xs',
				citation.isBankAnalytics
					? 'bg-[#FFF0EF] border-[#EF3124]/25'
					: 'bg-[#F5F5F5] border-black/5',
			)}
		>
			<button
				type='button'
				onClick={() => setOpen(p => !p)}
				className='w-full text-left cursor-pointer flex gap-2 items-baseline'
				title={citation.quote ? 'Показать цитату' : undefined}
			>
				<span className='font-semibold shrink-0'>[{citation.label}]</span>
				<span className='text-[#222224]'>
					{citation.isBankAnalytics ? 'Альфа-Банк · ' : ''}
					{citation.title}
				</span>
			</button>
			{open && citation.quote && (
				<p className='mt-1.5 text-neutral-600 leading-relaxed'>
					«{citation.quote}»
				</p>
			)}
			{open && citation.url && (
				<a
					href={citation.url}
					target='_blank'
					rel='noopener noreferrer'
					className='mt-1 inline-block link-underlined text-neutral-500'
				>
					открыть источник
				</a>
			)}
		</div>
	)
}

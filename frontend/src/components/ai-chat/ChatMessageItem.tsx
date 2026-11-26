import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'feather-icons-react'
import { motion, AnimatePresence } from 'framer-motion'
import type { AiSourceCitation, ChatMessage } from '@/types/ai'
import { TypewriterText } from './TypewriterText'
import { SourceBadgeGroup } from './SourceBadge'
import { CardChangesNotice } from './CardChangesNotice'
import { cn } from '@/lib/utils'

interface ChatMessageItemProps {
	message: ChatMessage
	onStreamComplete?: (id: string) => void
	onSuggestion?: (text: string) => void
}

const CITATION_LABEL = /[A-ZА-Я]{1,2}\d+/g
const CITATION_LIST = String.raw`\[\s*${CITATION_LABEL.source}(?:\s*,\s*${CITATION_LABEL.source})*\s*\]`
const CITATION_GROUP = new RegExp(String.raw`${CITATION_LIST}(?:[ \t,;]*${CITATION_LIST})*`, 'g')

// Метки [N1, N2] и [N1] [N2] заменяются одной группой источников на своём месте.
// Источники без метки в тексте — после ответа; переносы строк сохраняются.
const withCitations = (text: string, citations: AiSourceCitation[] = []) => {
	const byLabel = new Map(citations.map(c => [c.label, c]))
	const used = new Set<string>()
	const parts: ReactNode[] = []
	let last = 0
	for (const group of text.matchAll(CITATION_GROUP)) {
		parts.push(text.slice(last, group.index))
		last = group.index + group[0].length
		const sources = (group[0].match(CITATION_LABEL) ?? []).flatMap(label => {
			const source = byLabel.get(label)
			if (!source) return []
			used.add(source.id)
			return [source]
		})
		if (sources.length) parts.push(<SourceBadgeGroup key={group.index} sources={sources} />)
	}
	parts.push(text.slice(last))
	const rest = citations.filter(c => !used.has(c.id))
	return { parts, rest }
}

export const ChatMessageItem = ({
	message,
	onStreamComplete,
	onSuggestion,
}: ChatMessageItemProps) => {
	const [showTrace, setShowTrace] = useState(false)

	// 1. Сообщение пользователя
	if (message.role === 'user') {
		return (
			<div>
				<div className='user-message-bubble'>
					{message.content}
				</div>
			</div>

		)
	}

	const { parts, rest } = withCitations(message.content, message.citations)

	// 2. Сообщение ИИ-ассистента
	return (
		<div className='self-start max-w-[92%] text-[15px] text-[#222224] leading-relaxed space-y-2'>
			{/* Если от бэкенда пришел блок trace — можно аккуратно раскрыть цепочку рассуждений */}
			{message.trace && message.trace.executedSteps.length > 0 && (
				<div className='mb-1'>
					<button
						type='button'
						onClick={() => setShowTrace(prev => !prev)}
						className='inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#222224] transition-colors cursor-pointer select-none'
					>
						<span>
							Проанализировано шагов: {message.trace.executedSteps.length}
						</span>
						<ChevronDown
							className={cn(
								'w-3.5 h-3.5 transition-transform duration-200',
								showTrace && 'rotate-180',
							)}
						/>
					</button>

					<AnimatePresence initial={false}>
						{showTrace && (
							<motion.div
								initial={{ height: 0, opacity: 0 }}
								animate={{ height: 'auto', opacity: 1 }}
								exit={{ height: 0, opacity: 0 }}
								transition={{ duration: 0.25 }}
								className='overflow-hidden'
							>
								<div className='mt-1.5 p-3 rounded-2xl bg-[#F2F3F5]/70 border border-neutral-200/70 text-xs text-neutral-600 space-y-1'>
									<ul className='list-disc pl-4 space-y-0.5'>
										{message.trace.executedSteps.map((step, idx) => (
											<li key={idx}>{step}</li>
										))}
									</ul>
								</div>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			)}

			{/* Основной текст ответа + ссылки на источники (пока печатается — простым текстом) */}
			<p className='whitespace-pre-line leading-loose'>
				{message.isStreaming ? (
					<TypewriterText
						text={message.content}
						speed={10}
						onComplete={() => onStreamComplete?.(message.id)}
					/>
				) : (
					<span>{parts}</span>
				)}

				{!message.isStreaming && rest.length > 0 && (
					<SourceBadgeGroup sources={rest} />
				)}
			</p>

			{!message.isStreaming && message.changes && <CardChangesNotice changes={message.changes} />}

			{/* Вопросы, с которых можно продолжить, — одним нажатием */}
			{!message.isStreaming &&
				message.suggestions &&
				message.suggestions.length > 0 && (
					<div className='flex flex-wrap gap-2 pt-1'>
						{message.suggestions.map(s => (
							<button
								key={s}
								type='button'
								onClick={() => onSuggestion?.(s)}
								className='citation-pill cursor-pointer'
							>
								{s}
							</button>
						))}
					</div>
				)}
		</div>
	)
}

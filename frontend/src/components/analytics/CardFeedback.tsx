import { useState } from 'react'
import { sendCardFeedback } from '@/services/analyticsService'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

// Причины «не полезно» — те же, что принимает ML (FEEDBACK_REASONS в alfa_ml/api.py):
// по ним считается доля полезных карточек в GET /v1/quality
const REASONS = [
	'не про мой бизнес',
	'уже знал',
	'неточный вывод',
	'непонятно',
	'нет действия',
]

export const CardFeedback = ({ cardId }: { cardId: string }) => {
	const [state, setState] = useState<'idle' | 'ask_reason' | 'sent'>('idle')
	const [sending, setSending] = useState(false)

	const send = async (useful: boolean, reason?: string) => {
		setSending(true)
		try {
			await sendCardFeedback(cardId, useful, reason)
			setState('sent')
		} catch {
			toast.error('Не удалось сохранить оценку карточки')
		} finally {
			setSending(false)
		}
	}

	if (state === 'sent')
		return <div className='text-xs text-neutral-400'>Спасибо за обратную связь!</div>

	return (
		<div className='flex flex-wrap items-center gap-2 text-xs text-neutral-500'>
			<span>Карточка полезна?</span>
			<button
				type='button'
				disabled={sending}
				onClick={() => send(true)}
				className='filter-tab filter-tab-inactive text-xs'
			>
				да
			</button>
			<button
				type='button'
				onClick={() => setState('ask_reason')}
				className={cn(
					'filter-tab text-xs',
					state === 'ask_reason'
						? 'filter-tab-active text-xs'
						: 'filter-tab-inactive',
				)}
			>
				нет
			</button>
			{state === 'ask_reason' &&
				REASONS.map(r => (
					<button
						key={r}
						type='button'
						onClick={() => send(false, r)}
					disabled={sending}
						className='filter-tab filter-tab-inactive text-xs'
					>
						{r}
					</button>
				))}
		</div>
	)
}

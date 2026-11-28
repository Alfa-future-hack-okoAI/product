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

// «нет» сохраняется сразу одним касанием; причина — по желанию, повторная оценка её дописывает
// (ML хранит одну оценку на пару карточка × пользователь и заменяет прежнюю)
export const CardFeedback = ({ cardId }: { cardId: string }) => {
	const [state, setState] = useState<'idle' | 'not_useful' | 'sent'>('idle')
	const [sending, setSending] = useState(false)

	const send = async (useful: boolean, reason?: string) => {
		setSending(true)
		try {
			await sendCardFeedback(cardId, useful, reason)
			setState(useful || reason ? 'sent' : 'not_useful')
		} catch {
			toast.error('Не удалось сохранить оценку карточки')
		} finally {
			setSending(false)
		}
	}

	if (state === 'sent')
		return <div className='text-xs text-neutral-400'>Спасибо за обратную связь!</div>

	if (state === 'not_useful')
		return (
			<div className='flex flex-wrap items-center gap-2 text-xs text-neutral-500'>
				<span>Спасибо! Почему? (можно не отвечать)</span>
				{REASONS.map(r => (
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
				disabled={sending}
				onClick={() => send(false)}
				className={cn('filter-tab filter-tab-inactive text-xs')}
			>
				нет
			</button>
		</div>
	)
}

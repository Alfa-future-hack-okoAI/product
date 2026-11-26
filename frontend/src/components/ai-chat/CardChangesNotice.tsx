import { CLAIM_BLOCK_LABELS, type ClaimBlock } from '@/types/analytics'
import type { CardChanges } from '@/types/ai'

const STATUS: Record<string, string> = {
	high_risk: 'Высокий риск',
	opportunity: 'Возможность',
	unaccounted: 'Не учтено',
}
const LEVEL: Record<string, string> = { low: 'низкий', medium: 'средний', high: 'высокий' }

function assessment(value: string | null) {
	if (!value) return 'Нет оценки'
	const [status, level] = value.split('/')
	return STATUS[status] && LEVEL[level] ? `${STATUS[status]}, уровень ${LEVEL[level]}` : value
}

export function CardChangesNotice({ changes }: { changes: CardChanges }) {
	if (!changes.rebuilt) {
		return <p className='rounded-xl bg-amber-50 p-3 text-sm text-amber-900'>Карточку не удалось пересобрать. Выводы прежние.</p>
	}
	const blocks = Object.keys(CLAIM_BLOCK_LABELS) as ClaimBlock[]
	return (
		<section className='space-y-2 rounded-xl border border-neutral-200 bg-white p-3 text-sm'>
			<h3 className='font-semibold'>Изменения в карточке · версия {changes.from_version} → {changes.to_version}</h3>
			{changes.status && (
				<p>Оценка · {assessment(changes.status.was)} → {assessment(changes.status.now)}</p>
			)}
			{changes.channels.map(({ template, channel, was, now }) => (
				<p key={`${template}:${channel}`}>{channel} · {assessment(was)} → {assessment(now)}</p>
			))}
			{blocks.map(block => {
				const diff = changes.blocks[block]
				if (!diff) return null
				return (
					<div key={block}>
						<h4 className='text-[1.125rem] font-medium'>{CLAIM_BLOCK_LABELS[block]}</h4>
						<ul className='mt-1 space-y-1'>
							{diff.added.map((text, index) => (
								<li key={`added-${index}`}><span className='font-medium text-[#0ACB5B]'>Добавлено</span> · {text}</li>
							))}
							{diff.removed.map((text, index) => (
								<li key={`removed-${index}`}><span className='font-medium text-[#EF3124]'>Убрано</span> · <del>{text}</del></li>
							))}
						</ul>
					</div>
				)
			})}
			{!changes.status && !changes.channels.length && !Object.keys(changes.blocks).length && <p>Выводы остались прежними.</p>}
		</section>
	)
}

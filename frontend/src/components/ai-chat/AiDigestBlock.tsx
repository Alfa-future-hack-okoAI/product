import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { AiDigestResponse, DigestEntryCard } from '@/types/ai'
import { TypewriterText } from './TypewriterText'
import { SourceBadgeGroup } from './SourceBadge'
import { formatDateTime } from '@/lib/format'

interface AiDigestBlockProps {
	digest: AiDigestResponse
	animate?: boolean
}

// Разговор о карточке в чате: те же параметры, что у «Подробнее» в аналитике
const cardChatUrl = (card: DigestEntryCard) => {
	const params = new URLSearchParams({ contextFeedItemId: card.newsId ?? '', title: card.title })
	if (card.revision && card.revision > 0) {
		params.set('cardId', card.cardId)
		params.set('revision', String(card.revision))
	}
	return `/ai?${params}`
}

const Row = ({ label, text, strong = false }: { label: string; text?: string | null; strong?: boolean }) =>
	text ? (
		<div className='grid gap-x-6 gap-y-0.5 sm:grid-cols-[150px_1fr]'>
			<dt className={`pt-0.5 text-[13px] font-medium ${strong ? 'text-[#B3261E]' : 'text-neutral-500'}`}>{label}</dt>
			<dd className={`text-[15px] leading-snug ${strong ? 'font-semibold' : ''}`}>{text}</dd>
		</div>
	) : null

// Карточка выпуска: заголовок новости, «К разбору», три строки — что изменилось, что это для компании, что проверить
const DigestCard = ({ card }: { card: DigestEntryCard }) => (
	<article className='rounded-2xl border border-neutral-100 bg-white px-5 py-4 sm:px-6 sm:py-5'>
		<div className='mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-1'>
			<div>
				<span className={`text-xs font-medium ${card.status === 'opportunity' ? 'text-emerald-700' : 'text-[#B3261E]'}`}>
					{card.statusLabel}
				</span>
				<h3 className='text-[19px] font-semibold leading-snug'>{card.title}</h3>
			</div>
			{card.newsId && (
				<Link to={cardChatUrl(card)} state={{ autoQuestionId: crypto.randomUUID() }} className='shrink-0 pt-4 text-[14px] font-medium text-[#B3261E] hover:underline'>
					К разбору →
				</Link>
			)}
		</div>
		<dl className='flex flex-col gap-2.5'>
			<Row label='Что изменилось' text={card.whatHappened} />
			<Row label='Для компании' text={card.forCompany} />
			<Row label='Что проверить' text={card.check} strong />
		</dl>
	</article>
)

const DigestDetails = ({ digest }: { digest: AiDigestResponse }) => (
	<>
		{digest.triggers.length > 0 && (
			<div>
				<h3 className='text-[16px] font-semibold mb-1.5'>Ключевой триггер из новостей</h3>
				<ul className='list-disc pl-5 space-y-1.5 text-[15px] leading-relaxed'>
					{digest.triggers.map(trig => (
						<li key={trig.id}>
							<span>{trig.text} </span>
							<SourceBadgeGroup sources={trig.sources} />
						</li>
					))}
				</ul>
			</div>
		)}
		{digest.businessImpact.length > 0 && (
			<div>
				<h3 className='text-[16px] font-semibold mb-1.5'>Влияние на ваш бизнес</h3>
				<ol className='list-decimal pl-5 space-y-1.5 text-[15px] leading-relaxed'>
					{digest.businessImpact.map((impact, idx) => <li key={idx}>{impact}</li>)}
				</ol>
			</div>
		)}
		{digest.recommendedActions.length > 0 && (
			<div>
				<h3 className='text-[16px] font-semibold mb-1.5'>Рекомендуемые действия на сегодня</h3>
				<ol className='list-decimal pl-5 space-y-1.5 text-[15px] leading-relaxed'>
					{digest.recommendedActions.map((action, idx) => <li key={idx}>{action}</li>)}
				</ol>
			</div>
		)}
	</>
)

export const AiDigestBlock = ({ digest, animate = false }: AiDigestBlockProps) => {
	const [full, setFull] = useState(false)
	const entry = digest.entry
	const cards = entry ? [...(entry.risks?.cards ?? []), ...(entry.opportunities?.cards ?? [])] : []
	const sentences = entry
		? [
			{ label: 'Главный риск', text: entry.risks?.text, tone: 'risk' },
			{ label: entry.opportunities?.fromEarlierWeeks ? 'Возможность прошлых недель' : 'Возможность', text: entry.opportunities?.text, tone: 'opportunity' },
		].filter(s => s.text)
		: []
	const hasDetails = digest.triggers.length > 0 || digest.businessImpact.length > 0 || digest.recommendedActions.length > 0

	const header = (
		<div className='mb-4'>
			<h2 className='text-[26px] font-semibold leading-tight'>Дайджест и рекомендации</h2>
			<p className='mt-1 text-[14px] text-neutral-500'>
				Выпуск · <time dateTime={digest.createdAt}>{formatDateTime(digest.createdAt)}</time>
			</p>
		</div>
	)

	// Старые дайджесты и дайджесты, где ML не дал карточек: прежний вид
	if (!cards.length && !sentences.length) {
		return (
			<div data-timeline-entry className='text-[#222224] space-y-4 mb-6'>
				{header}
				<p className='text-[15px] leading-relaxed'>
					<TypewriterText text={digest.greeting} speed={8} animate={animate} />
				</p>
				<DigestDetails digest={digest} />
			</div>
		)
	}

	return (
		<div data-timeline-entry className='text-[#222224] mb-6'>
			{header}
			{sentences.length > 0 && (
				<div className='mb-3 flex flex-col gap-2'>
					{sentences.map(s => (
						<div key={s.tone} className={`rounded-2xl px-5 py-3 ${s.tone === 'risk' ? 'bg-[#FDECEA]' : 'bg-[#E8F5EE]'}`}>
							<div className={`text-[13px] font-semibold ${s.tone === 'risk' ? 'text-[#B3261E]' : 'text-emerald-800'}`}>{s.label}</div>
							<p className='text-[15px] leading-snug'>
								<TypewriterText text={s.text ?? ''} speed={8} animate={animate} />
							</p>
						</div>
					))}
				</div>
			)}
			<div className='flex flex-col gap-3'>
				{cards.map(card => <DigestCard key={card.cardId} card={card} />)}
			</div>
			{hasDetails && (
				<>
					<button
						type='button'
						onClick={() => setFull(v => !v)}
						className='mt-4 rounded-xl border border-neutral-200 bg-white px-5 py-2.5 text-[14px] font-semibold hover:bg-neutral-50'
					>
						{full ? 'Свернуть полный выпуск' : 'Показать полный выпуск'}
					</button>
					{full && <div className='mt-4 space-y-4'><DigestDetails digest={digest} /></div>}
				</>
			)}
		</div>
	)
}

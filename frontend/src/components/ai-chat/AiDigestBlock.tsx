import { Link } from 'react-router-dom'
import type { AiDigestResponse, DigestEntrySide } from '@/types/ai'
import { TypewriterText } from './TypewriterText'
import { SourceBadgeGroup } from './SourceBadge'
import { formatDateTime } from '@/lib/format'

interface AiDigestBlockProps {
	digest: AiDigestResponse
	animate?: boolean
}

// Одно предложение дайджеста-входа и карточки под ним. Нажатие открывает разговор о новости карточки.
const EntrySide = ({ label, side, animate }: { label: string; side: DigestEntrySide; animate: boolean }) => {
	if (!side.text) return null
	return (
		<div>
			<p className='text-[16px] leading-relaxed'>
				<span className='font-semibold'>{label}: </span>
				<TypewriterText text={side.text} speed={8} animate={animate} />
			</p>
			{side.cards.length > 0 && (
				<ul className='mt-1.5 flex flex-col gap-1'>
					{side.cards.map(card => (
						<li key={card.cardId}>
							{card.newsId ? (
								<Link
									className='text-[14px] text-[#900013] hover:underline'
									to={`/ai?${new URLSearchParams({ contextFeedItemId: card.newsId, title: card.title })}`}
								>
									{card.title} ↗
								</Link>
							) : (
								<span className='text-[14px]'>{card.title}</span>
							)}
							<span className='ml-2 text-xs text-neutral-400'>{card.statusLabel}</span>
						</li>
					))}
				</ul>
			)}
		</div>
	)
}

const DigestDetails = ({ digest }: { digest: AiDigestResponse }) => (
	<>
		{/* Ключевой триггер из новостей */}
		{digest.triggers.length > 0 && (
			<div>
				<h3 className='text-[16px] font-semibold mb-1.5'>
					Ключевой триггер из новостей
				</h3>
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

		{/* Влияние на ваш бизнес */}
		{digest.businessImpact.length > 0 && (
			<div>
				<h3 className='text-[16px] font-semibold mb-1.5'>
					Влияние на ваш бизнес
				</h3>
				<ol className='list-decimal pl-5 space-y-1.5 text-[15px] leading-relaxed'>
					{digest.businessImpact.map((impact, idx) => (
						<li key={idx}>{impact}</li>
					))}
				</ol>
			</div>
		)}

		{/* Рекомендуемые действия на сегодня */}
		{digest.recommendedActions.length > 0 && (
			<div>
				<h3 className='text-[16px] font-semibold mb-1.5'>
					Рекомендуемые действия на сегодня
				</h3>
				<ol className='list-decimal pl-5 space-y-1.5 text-[15px] leading-relaxed'>
					{digest.recommendedActions.map((action, idx) => (
						<li key={idx}>{action}</li>
					))}
				</ol>
			</div>
		)}
	</>
)

export const AiDigestBlock = ({ digest, animate = false }: AiDigestBlockProps) => {
	// Два предложения (риски, возможности) — то, что читают на ходу; остальное свёрнуто под «Подробнее».
	// У дайджестов без entry (старые или ML не ответил) всё показывается сразу, как раньше.
	const entry = digest.entry
	const hasEntry = Boolean(entry && (entry.risks.text || entry.opportunities.text))
	const hasDetails = digest.triggers.length > 0 || digest.businessImpact.length > 0 || digest.recommendedActions.length > 0
	return (
		<div data-timeline-entry className='text-[#222224] space-y-4 mb-6'>
			<div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
				<h2 className='text-[19px] font-semibold'>Дайджест и рекомендации</h2>
				<time dateTime={digest.createdAt} className='text-xs text-neutral-400'>
					{formatDateTime(digest.createdAt)}
				</time>
			</div>

			{hasEntry && entry ? (
				<>
					<EntrySide label='Риски' side={entry.risks} animate={animate} />
					<EntrySide label='Возможности' side={entry.opportunities} animate={animate} />
					{hasDetails && (
						<details className='group'>
							<summary className='cursor-pointer text-[14px] text-neutral-500 hover:text-neutral-700'>
								Подробнее
							</summary>
							<div className='mt-3 space-y-4'>
								<DigestDetails digest={digest} />
							</div>
						</details>
					)}
				</>
			) : (
				<>
					<p className='text-[15px] leading-relaxed'>
						<TypewriterText text={digest.greeting} speed={8} animate={animate} />
					</p>
					<DigestDetails digest={digest} />
				</>
			)}
		</div>
	)
}

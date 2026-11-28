import type { AiDigestResponse } from '@/types/ai'
import { TypewriterText } from './TypewriterText'
import { SourceBadgeGroup } from './SourceBadge'
import { formatDateTime } from '@/lib/format'

interface AiDigestBlockProps {
	digest: AiDigestResponse
	animate?: boolean
}

export const AiDigestBlock = ({ digest, animate = false }: AiDigestBlockProps) => {
	return (
		<div data-timeline-entry className='text-[#222224] space-y-4 mb-6'>
			<div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
				<h2 className='text-[19px] font-semibold'>Дайджест и рекомендации</h2>
				<time dateTime={digest.createdAt} className='text-xs text-neutral-400'>
					{formatDateTime(digest.createdAt)}
				</time>
			</div>

			<p className='text-[15px] leading-relaxed'>
				<TypewriterText text={digest.greeting} speed={8} animate={animate} />
			</p>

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
		</div>
	)
}

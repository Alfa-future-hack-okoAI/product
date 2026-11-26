import { SourceCountBadge } from '@/components/ai-chat/SourceBadge'
import type { CardCitation, CardClaim } from '@/types/analytics'

// Утверждения блока карточки с меткой происхождения: факт из новости или
// профиля, позиция банка, вывод модели, гипотеза. По метке видно, чему можно
// верить как источнику, а что — интерпретация (ограничение 04 кейса).
const KIND: Record<CardClaim['kind'], string> = {
	fact: 'Факт',
	bank: 'Позиция банка',
	ai: 'Вывод модели',
	hypothesis: 'Гипотеза',
}

export function ClaimList({ claims, citations }: { claims: CardClaim[]; citations: CardCitation[] }) {
	const byId = new Map(citations.map(source => [source.id, source]))
	const renderSources = (ids: string[]) => {
		const sources = ids.flatMap(id => {
			const source = byId.get(id)
			return source ? [source] : []
		})
		return sources.length > 0 && (
			<span className='ml-1.5 inline-flex align-baseline'>
				<SourceCountBadge sources={sources} />
			</span>
		)
	}
	return (
		<ul className='space-y-1.5 text-sm leading-relaxed'>
			{claims.map((claim, index) => (
				<li key={index} className='space-y-1.5'>
					<div>
						<span className='badge-base mr-1.5 inline-flex border-none bg-neutral-200 text-xs text-[#6C6C6C] align-baseline'>
							{KIND[claim.kind]}
						</span>
						<span>{claim.text}</span>
						{renderSources(claim.sourceIds)}
					</div>
					{claim.quote && (
						<blockquote className='mt-1 border-l-2 border-neutral-300 pl-3 text-xs text-neutral-600'>
							«{claim.quote}»
						</blockquote>
					)}
					{Boolean(claim.chain?.length) && (
						<ol aria-label='Цепочка последствий' className='ml-2 space-y-1.5 border-l border-neutral-200 pl-3'>
							{claim.chain?.map((link, step) => (
								<li key={step} className='flex items-baseline gap-1.5'>
									<span aria-hidden='true' className='shrink-0 text-neutral-400'>{step > 0 ? '→' : '•'}</span>
									<div className='min-w-0'>
										<span>{link.text}</span>
										{renderSources(link.sourceIds)}
									</div>
								</li>
							))}
						</ol>
					)}
				</li>
			))}
		</ul>
	)
}

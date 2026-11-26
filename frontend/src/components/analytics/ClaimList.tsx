import { SourceCountBadge } from '@/components/ai-chat/SourceBadge'
import { cn } from '@/lib/utils'
import type { CardCitation, CardClaim } from '@/types/analytics'

// Утверждения блока карточки с меткой происхождения: факт из новости или
// профиля, позиция банка, вывод модели, гипотеза. По метке видно, чему можно
// верить как источнику, а что — интерпретация (ограничение 04 кейса).
const KIND: Record<CardClaim['kind'], string> = {
	fact: 'Факт',
	bank: 'Альфа-Банк',
	ai: 'Вывод ИИ',
	hypothesis: 'Гипотеза',
}

export function ClaimList({ claims, citations, implicitKind, bulleted = false }: {
	claims: CardClaim[]
	citations: CardCitation[]
	implicitKind?: CardClaim['kind']
	bulleted?: boolean
}) {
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
		<ul className={cn('space-y-1.5 text-sm leading-relaxed', bulleted && 'list-disc pl-5')}>
			{claims.map((claim, index) => (
				<li key={index} className='space-y-1.5'>
					<div>
						{claim.kind !== implicitKind && (
							<span className='badge-base mr-1.5 inline-flex border-none bg-neutral-200 text-xs text-[#6C6C6C] align-baseline'>
								{KIND[claim.kind]}
							</span>
						)}
						<span>{claim.text}</span>
						{renderSources(claim.sourceIds)}
					</div>
					{claim.quote && (
						<blockquote className={cn(
							'mt-1 border-l-2 pl-3 text-xs',
							implicitKind === 'bank' ? 'border-[#EF3124]/40 text-[#222224]/70' : 'border-neutral-300 text-neutral-500 italic',
						)}>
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

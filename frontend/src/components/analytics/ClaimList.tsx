import { SourceBadge } from '@/components/ai-chat/SourceBadge'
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
	const sources = (ids: string[]) => ids.map(id => {
		const source = byId.get(id)
		return source && <SourceBadge key={id} source={source} />
	})
	return (
		<ul className='space-y-2.5 text-sm leading-relaxed'>
			{claims.map((claim, index) => (
				<li key={index}>
					<span className='badge-base bg-[#EFEFEF] border-none text-[#6C6C6C] text-xs mr-1.5'>
						{KIND[claim.kind]}
					</span>
					{claim.text}
					<span className='ml-1 inline-flex flex-wrap gap-1'>{sources(claim.sourceIds)}</span>
					{claim.quote && (
						<blockquote className='mt-1 border-l-2 border-neutral-300 pl-3 text-xs text-neutral-600'>
							«{claim.quote}»
						</blockquote>
					)}
					{Boolean(claim.chain?.length) && (
						<ol aria-label='Цепочка последствий' className='mt-2 space-y-1.5 rounded-xl bg-white/70 p-2.5 text-xs'>
							{claim.chain?.map((link, step) => (
								<li key={step} className='flex items-baseline gap-2'>
									<span aria-hidden='true' className='w-3 shrink-0 text-neutral-500'>{step > 0 ? '→' : '•'}</span>
									<div>
										{link.text}
										<span className='ml-1 inline-flex flex-wrap gap-1'>{sources(link.sourceIds)}</span>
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

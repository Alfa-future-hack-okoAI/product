import type { CardClaim } from '@/types/analytics'

// Утверждения блока карточки с меткой происхождения: факт из новости или
// профиля, позиция банка, вывод модели, гипотеза. По метке видно, чему можно
// верить как источнику, а что — интерпретация (ограничение 04 кейса).
const KIND: Record<CardClaim['kind'], string> = {
	fact: 'факт',
	bank: 'Альфа-Банк',
	ai: 'вывод ИИ',
	hypothesis: 'гипотеза',
}

export const ClaimList = ({ claims }: { claims: CardClaim[] }) => (
	<ul className='space-y-1.5 text-sm leading-relaxed'>
		{claims.map((claim, index) => (
			<li key={index}>
				<span className='badge-base bg-[#EFEFEF] border-none text-[#6C6C6C] text-xs mr-1.5'>
					{KIND[claim.kind] ?? KIND.ai}
				</span>
				{claim.text}
			</li>
		))}
	</ul>
)

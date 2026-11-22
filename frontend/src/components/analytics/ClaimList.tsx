import type { CardClaim } from '@/types/analytics'
import { cn } from '@/lib/utils'

// Утверждения блока карточки с меткой происхождения: факт из новости или
// профиля, позиция банка, вывод модели, гипотеза. По метке видно, чему можно
// верить как источнику, а что — интерпретация (ограничение 04 кейса).
const KIND: Record<string, { label: string; className: string }> = {
	fact: { label: 'факт', className: 'bg-[#E8F7EE] text-[#0A7A3B]' },
	bank: { label: 'Альфа-Банк', className: 'bg-[#FFE8E6] text-[#B8231A]' },
	ai: { label: 'вывод ИИ', className: 'bg-[#EEF0FF] text-[#3B4CC0]' },
	hypothesis: { label: 'гипотеза', className: 'bg-[#FFF4E5] text-[#B45309]' },
}

export const ClaimList = ({ claims }: { claims: CardClaim[] }) => (
	<ul className='flex flex-col gap-1.5 text-sm leading-relaxed'>
		{claims.map((c, i) => {
			const k = KIND[c.kind] ?? KIND.ai
			return (
				<li key={i}>
					<span
						className={cn(
							'mr-1.5 inline-block rounded-full px-2 text-[11px] font-medium align-[1px]',
							k.className,
						)}
					>
						{k.label}
					</span>
					{c.text}
				</li>
			)
		})}
	</ul>
)

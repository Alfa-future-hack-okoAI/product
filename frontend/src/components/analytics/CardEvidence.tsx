import { useState } from 'react'
import { ChevronDown } from 'feather-icons-react'
import { motion } from 'framer-motion'
import type { CardCitation } from '@/types/analytics'
import { cn } from '@/lib/utils'
import { safeExternalUrl } from '@/lib/externalUrl'

// «На чём основано»: признаки компании, которые учла карточка, и дословные
// фрагменты источников — новость, отчёт Альфа-Банка (страница и строки),
// профиль компании. По ним каждое утверждение карточки можно проверить.

const KIND_LABEL: Record<string, string> = {
	news: 'Новость',
	alfa: 'Альфа-Банк',
	company: 'Компания',
	user: 'Со слов пользователя',
	template: 'Правило',
}

const where = (c: CardCitation) => {
	if (c.kind !== 'alfa') return c.title
	const page = c.page ? `с. ${c.page}` : ''
	const lines = c.lines ? `строки ${c.lines[0]}–${c.lines[1]}` : ''
	const date = c.publishedAt
		? new Date(c.publishedAt).toLocaleDateString('ru-RU')
		: ''
	return [c.title, [page, lines].filter(Boolean).join(', '), date].filter(Boolean).join(' · ')
}

interface CardEvidenceProps {
	companyFeatures: string[]
	citations: CardCitation[]
}

export const CardEvidence = ({
	companyFeatures,
	citations,
}: CardEvidenceProps) => {
	const [open, setOpen] = useState(false)
	if (!companyFeatures.length && !citations.length) return null
	return (
		<div className='detail-box'>
			<button
				type='button'
				aria-expanded={open}
				onClick={() => setOpen(p => !p)}
				className='w-full text-left font-semibold text-base cursor-pointer'
			>
				<span className='flex flex-wrap items-center gap-2'>
					На чём основано
					<motion.span aria-hidden='true' animate={{ rotate: open ? 180 : 0 }}
						transition={{ duration: 0.25 }} className='inline-flex items-center'>
						<ChevronDown className='w-3 h-3' />
					</motion.span>
					<span className='ml-2 text-xs font-normal text-neutral-500'>
						{citations.length} фрагм. источников
					</span>
				</span>
			</button>
			{open && (
				<div className='mt-2 flex flex-col gap-3 text-sm'>
					{companyFeatures.length > 0 && (
						<div>
							<div className='text-xs text-neutral-500 mb-1'>
								Данные о компании, которые были учтены при формировании карточки
							</div>
							<ul className='list-disc pl-5 space-y-0.5'>
								{companyFeatures.map((f, i) => (
									<li key={i}>{f}</li>
								))}
							</ul>
						</div>
					)}
					<div className='flex flex-col gap-1.5'>
						{citations.map(c => {
							const href = safeExternalUrl(c.url)
							return (
								<div
									key={c.id}
									className={cn(
										'rounded-xl border px-3 py-2 text-xs',
										c.isBankAnalytics
											? 'bg-[#FFF0EF] border-[#EF3124]/25'
											: 'bg-white border-black/5',
									)}
								>
									<div className='text-neutral-500 mb-0.5'>
										{KIND_LABEL[c.kind] ?? c.kind} ·{' '}
										{href ? (
											<a
												href={href}
												target='_blank'
												rel='noopener noreferrer'
												className='no-underline hover:underline hover:text-neutral-700'
											>
												{where(c)} ↗
											</a>
										) : where(c)}
									</div>
									<div className='text-[#222224] leading-relaxed'>
										«{c.quote}»
									</div>
								</div>
							)
						})}
					</div>
				</div>
			)}
		</div>
	)
}

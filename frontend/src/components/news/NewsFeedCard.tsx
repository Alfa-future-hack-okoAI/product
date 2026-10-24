import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MoreHorizontal, ArrowUpRight } from 'feather-icons-react'
import type { NewsFeedItem, ImpactStatus } from '@/types/news'
import type { FeedAction } from '@/services/newsService'
import { cn } from '@/lib/utils'
import okoLogoCard from '@/assets/oko-card.png'

const STATUS_BADGE_MAP: Record<
	ImpactStatus,
	{ label: string; className: string }
> = {
	high_risk: { label: 'высокий риск', className: 'badge-risk' },
	opportunity: { label: 'возможность', className: 'badge-opportunity' },
	unaccounted: { label: 'не учтена', className: 'badge-unaccounted-amber' },
	not_analyzed: {
		label: 'не анализировалась',
		className: 'badge-not-analyzed',
	},
}

const getRankCircleClass = (rank: number) => {
	if (rank <= 3) return 'rank-low' // 1-3 зеленая
	if (rank <= 7) return 'rank-medium' // 4-7 оранжевая
	return 'rank-high' // 8-10 красная
}

const getSourceBadgeColor = (source: string) => {
	const s = source.toUpperCase()
	if (s.includes('INTERFAX')) return 'bg-[#0099CC] text-white'
	if (s.includes('TASS')) return 'bg-[#1D2B64] text-white'
	return 'bg-neutral-200 text-neutral-700'
}

interface NewsFeedCardProps {
	item: NewsFeedItem
	index: number
	onDiscussWithAi: (item: NewsFeedItem) => void
	onAction: (action: FeedAction) => void // меню «•••»: скрыть / отметить как важное
}

export const NewsFeedCard = ({
	item,
	index,
	onDiscussWithAi,
	onAction,
}: NewsFeedCardProps) => {
	const [menuOpen, setMenuOpen] = useState(false)
	const [showSameEvent, setShowSameEvent] = useState(false)
	const sameEvent = item.sameEvent ?? []
	const menuRef = useRef<HTMLDivElement>(null)
	const badge = STATUS_BADGE_MAP[item.status]

	useEffect(() => {
		const handleClickOutside = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
				setMenuOpen(false)
			}
		}
		if (menuOpen) document.addEventListener('mousedown', handleClickOutside)
		return () => document.removeEventListener('mousedown', handleClickOutside)
	}, [menuOpen])

	return (
		<motion.article
			initial={{ opacity: 0, y: 18 }}
			whileInView={{ opacity: 1, y: 0 }}
			viewport={{ once: true, amount: 0.15 }}
			transition={{
				duration: 0.35,
				delay: index * 0.06, // стаггер при появлении
				ease: [0.22, 1, 0.36, 1],
			}}
			className='news-feed-card'
		>
			{/* Левая часть: превью новости или дефолтная красная плашка ОКО */}
			<a
				href={item.url}
				target='_blank'
				rel='noopener noreferrer'
				className='w-full sm:w-[150px] h-[88px] rounded-xl overflow-hidden shrink-0 block no-underline'
			>
				{item.imageUrl ? (
					<img
						src={item.imageUrl}
						alt={item.title}
						className='w-full h-full object-cover transition-transform duration-300 hover:scale-105'
					/>
				) : (
					<img
						src={okoLogoCard}
						alt='A'
						className='w-full h-full object-cover transition-transform duration-300 hover:scale-105'
					/>
				)}
			</a>

			{/* Центральная часть: Заголовок + нижняя инфо-панель */}
			<div className='flex-1 flex flex-col justify-between min-w-0 py-0.5'>
				{/* Заголовок-ссылка на первоисточник */}
				<a
					href={item.url}
					target='_blank'
					rel='noopener noreferrer'
					className='no-underline group inline-flex items-baseline gap-1 text-[#222224] hover:text-[#EF3124] transition-colors'
				>
					<h3 className='text-[16px] font-semibold'>
						{item.title}
						<ArrowUpRight className='inline-block w-4 h-4 ml-1 mb-2 translate-y-[2px] text-neutral-700 group-hover:text-[#EF3124]' />
					</h3>
				</a>

				{/* Нижняя информационная строка: СМИ, время, статус, ранг */}
				<div className='flex flex-wrap items-center gap-x-2 gap-y-1.5 mt-3 text-xs'>
					{/* Иконка + название СМИ */}
					<div className='inline-flex items-center gap-1.5 font-semibold text-[#222224]'>
						{item.sourceLogo ? (
							<img
								src={item.sourceLogo}
								alt={item.source}
								className='w-4 h-4 rounded-full object-contain'
							/>
						) : (
							<span
								className={cn(
									'w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-bold',
									getSourceBadgeColor(item.source),
								)}
							>
								{item.source.charAt(0)}
							</span>
						)}
						<span className='tracking-tight text-[12px] uppercase -mb-0.5'>
							{item.source}
						</span>
					</div>

					<span className='text-neutral-300'>•</span>

					{/* Дата и время */}
					<span className='text-[#797979] text-[12px] font-semibold -mb-0.5'>
						{item.publishedAt}
					</span>

					<span className='text-neutral-300'>•</span>

					{/* Плашка статуса */}
					<span
						className={cn('badge-base text-[12px] py-0 px-2', badge.className)}
					>
						{badge.label}
					</span>

					{item.pinned && (
						<>
							<span className='text-neutral-300'>•</span>
							<span className='badge-base text-[12px] py-0 px-2 bg-[#FFF4E5] text-[#B45309] border border-[#D97706]/30'>
								важное
							</span>
						</>
					)}

					{/* Кружок ранга (если новость проанализирована) */}
					{typeof item.rank === 'number' && (
						<>
							<span className='text-neutral-300'>•</span>
							<span
								title={`Важность: ${item.rank} из 10`}
								className={cn('rank-circle', getRankCircleClass(item.rank))}
							>
								{item.rank}
							</span>
						</>
					)}
				</div>

				{/* Пересказы того же события в других СМИ: ML свернул их под эту новость */}
				{sameEvent.length > 0 && (
					<div className='mt-2 text-xs'>
						<button
							type='button'
							onClick={() => setShowSameEvent(p => !p)}
							className='text-neutral-500 hover:text-[#222224] cursor-pointer'
						>
							{showSameEvent
								? 'скрыть'
								: `ещё ${sameEvent.length} публ. о том же событии`}
						</button>
						{showSameEvent && (
							<ul className='mt-1.5 space-y-1'>
								{sameEvent.map(x => (
									<li key={x.id} className='text-neutral-600'>
										{x.url ? (
											<a
												href={x.url}
												target='_blank'
												rel='noopener noreferrer'
												className='hover:text-[#EF3124]'
											>
												{x.title}
											</a>
										) : (
											x.title
										)}
										<span className='text-neutral-400'>
											{' '}
											· {x.source} · {x.publishedAt}
										</span>
									</li>
								))}
							</ul>
						)}
					</div>
				)}
			</div>

			{/* Правая колонка: Меню (сверху) + Кнопка "ai ↗" (снизу) */}
			<div className='flex sm:flex-col items-end justify-between shrink-0'>
				{/* Кнопка меню ••• */}
				<div className='relative' ref={menuRef}>
					<button
						type='button'
						onClick={() => setMenuOpen(prev => !prev)}
						title='Действия с новостью'
						aria-label='Действия с новостью'
						className='rounded-full px-1 text-[#222224] bg-[#EFEFEF] hover:text-[#EF3124] hover:bg-neutral-100 transition-colors cursor-pointer'
					>
						<MoreHorizontal className='w-6 h-6 -mt-1 -mb-1' />
					</button>

					{menuOpen && (
						<div className='absolute right-0 top-7 z-20 w-44 rounded-xl bg-white shadow-lg border border-neutral-200/80 py-1 text-xs text-[#222224]'>
							<button
								type='button'
								onClick={() => {
									setMenuOpen(false)
									onAction('hide')
								}}
								className='w-full text-left px-3 py-2 hover:bg-neutral-100 transition-colors cursor-pointer'
							>
								Скрыть из ленты
							</button>
							<button
								type='button'
								onClick={() => {
									setMenuOpen(false)
									onAction(item.pinned ? 'unpin' : 'pin')
								}}
								className='w-full text-left px-3 py-2 hover:bg-neutral-100 transition-colors cursor-pointer'
							>
								{item.pinned ? 'Снять отметку «важное»' : 'Отметить как важное'}
							</button>
						</div>
					)}
				</div>

				{/* Кнопка отправки новости в чат с ИИ */}
				<button
					type='button'
					onClick={() => onDiscussWithAi(item)}
					className='btn-ai-mini'
					title='Подготовить резюме по этой новости с ИИ'
				>
					<span className='flex flex-row bg-oko-gradient bg-clip-text text-transparent'>
						ai
					</span>
					<ArrowUpRight className='w-3 h-3 text-[#900013]' />
				</button>
			</div>
		</motion.article>
	)
}

import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MoreHorizontal, ArrowUpRight } from 'feather-icons-react'
import type { NewsFeedItem, ImpactStatus } from '@/types/news'
import { cn } from '@/lib/utils'
import okoLogoCard from '@/assets/oko-card.png'
import type { FeedAction } from '@/services/newsService'
import { SameEventSources } from './SameEventSources'

const STATUS_BADGE_MAP: Record<
	ImpactStatus,
	{ label: string; className: string }
> = {
	high_risk: { label: 'высокий риск', className: 'badge-risk' },
	risk: { label: 'риск', className: 'badge-risk' },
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
	const s = (source || '').toUpperCase()
	if (s.includes('INTERFAX') || s.includes('ИНТЕРФАКС')) {
		return 'bg-[#0099CC] text-white'
	}
	if (s.includes('CBR') || s.includes('ЦБ') || s.includes('БАНК РОССИИ')) {
		return 'bg-[#1E3A8A] text-white'
	}
	if (s.includes('TASS') || s.includes('ТАСС')) {
		return 'bg-[#1D2B64] text-white'
	}
	return 'bg-neutral-200 text-neutral-700'
}

const getSourceInitial = (source: string) => {
	const s = (source || '').toUpperCase()
	if (s.includes('CBR') || s.includes('ЦБ') || s.includes('БАНК РОССИИ')) {
		return 'ЦБ'
	}
	if (s.includes('INTERFAX') || s.includes('ИНТЕРФАКС')) {
		return 'И'
	}
	return s.charAt(0) || 'N'
}

const getSourceName = (source: string) => {
	const name = (source || '').toUpperCase()
	if (name.includes('CBR') || name.includes('ЦБ') || name.includes('БАНК РОССИИ')) {
		return 'Банк России'
	}
	if (name.includes('INTERFAX') || name.includes('ИНТЕРФАКС')) {
		return 'Интерфакс'
	}
	return source
}

interface NewsFeedCardProps {
	item: NewsFeedItem
	index: number
	actionsDisabled: boolean
	onAction: (action: FeedAction) => void
	onDiscussWithAi: (item: NewsFeedItem) => void
}

export const NewsFeedCard = ({
	item,
	index,
	actionsDisabled,
	onAction,
	onDiscussWithAi,
}: NewsFeedCardProps) => {
	const [menuOpen, setMenuOpen] = useState(false)
	const menuRef = useRef<HTMLDivElement>(null)

	// Безопасный фоллбэк, если с бэка прилетит нестандартный статус
	const badge = STATUS_BADGE_MAP[item.status] ?? STATUS_BADGE_MAP.not_analyzed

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
			animate={{ opacity: 1, y: 0 }}
			transition={{
				duration: 0.35,
				delay: (index % 10) * 0.06, // стаггер внутри текущей порции по 10 штук
				ease: [0.22, 1, 0.36, 1],
			}}
			className={cn('news-feed-card', item.excluded && 'bg-[#F2F3F5]')}
			style={item.pinned ? { borderColor: 'rgba(239, 49, 36, 0.3)' } : undefined}
			aria-label={item.excluded ? `${item.title}, исключена из ленты` : undefined}
		>
			{/* Левая часть: превью новости или дефолтная красная плашка ОКО */}
			<a
				href={item.url}
				target='_blank'
				rel='noopener noreferrer'
				className={cn(
					'w-full sm:w-[150px] h-[88px] rounded-xl overflow-hidden shrink-0 block no-underline transition-opacity',
					item.excluded && 'opacity-60',
				)}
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
			<div className={cn('flex-1 flex flex-col justify-between min-w-0 py-0.5 transition-opacity', item.excluded && 'opacity-60')}>
				{item.notice && <p className='mb-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900'>{item.notice}</p>}
				{/* Заголовок-ссылка на первоисточник */}
				<a
					href={item.url}
					target='_blank'
					rel='noopener noreferrer'
					className='no-underline group inline-flex items-baseline gap-1 text-[#222224] hover:text-[#EF3124] transition-colors'
				>
					<h3 className='text-[16px] font-semibold'>{item.title}</h3>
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
									'w-4 h-4 rounded-full inline-flex items-center justify-center text-[8px] leading-none font-bold',
									getSourceBadgeColor(item.source),
								)}
							>
								{getSourceInitial(item.source)}
							</span>
						)}
						<span className='tracking-tight text-[12px] uppercase -mb-0.5'>
							{getSourceName(item.source)}
						</span>
					</div>

					{/* Дата и время */}
					<span className='inline-flex items-center gap-2'>
						<span className='text-neutral-300' aria-hidden='true'>•</span>
						<span className='text-[#797979] text-xs font-normal -mb-0.5 tabular-nums'>
							{item.publishedAt}
						</span>
					</span>

					{/* Плашка статуса */}
					<span className='inline-flex items-center gap-2'>
						<span className='text-neutral-300' aria-hidden='true'>•</span>
						<span className={cn('badge-base font-normal text-xs py-0 px-2', badge.className)}>
							{item.statusLabel ?? badge.label}
						</span>
					</span>

					{/* Кружок ранга (от 1 до 10) */}
					{typeof item.rank === 'number' && (
						<span className='inline-flex items-center gap-2'>
							<span className='text-neutral-300' aria-hidden='true'>•</span>
							<span
								title={`Важность: ${item.rank} из 10`}
								className={cn('rank-circle font-normal', getRankCircleClass(item.rank))}
							>
								{item.rank}
							</span>
						</span>
					)}
					{Boolean(item.sameEvent?.length) && (
						<div className='inline-flex min-w-0 items-baseline gap-2'>
							<span className='text-neutral-300' aria-hidden='true'>•</span>
							<SameEventSources sources={item.sameEvent} />
						</div>
					)}
					{item.pinned && <span className='sr-only'>Важное</span>}
				</div>
			</div>

			{/* Правая колонка: Меню (сверху) + Кнопка "ai ↗" (снизу) */}
			<div className='flex sm:flex-col items-end justify-between shrink-0'>
				{/* Кнопка меню ••• */}
				<div className='relative' ref={menuRef}>
					<button
						type='button'
						aria-label='Действия с новостью'
						disabled={actionsDisabled}
						onClick={() => setMenuOpen(prev => !prev)}
						className='rounded-full px-1 text-[#222224] bg-[#EFEFEF] hover:text-[#EF3124] hover:bg-neutral-100 transition-colors cursor-pointer'
					>
						<MoreHorizontal className='w-6 h-6 -mt-1 -mb-1' />
					</button>

					{menuOpen && (
						<div className='absolute overflow-hidden left-0 sm:left-auto sm:right-0 top-7 z-20 w-44 rounded-xl bg-white shadow-lg border border-neutral-200/80 text-xs text-[#222224]'>
							<button
								type='button'
								disabled={actionsDisabled}
								onClick={() => { setMenuOpen(false); onAction(item.excluded ? 'unhide' : 'hide') }}
								className='w-full text-left px-3 py-2 hover:bg-neutral-100 transition-colors cursor-pointer'
							>
								{item.excluded ? 'Вернуть в ленту' : 'Скрыть из ленты'}
							</button>
							<button
								type='button'
								disabled={actionsDisabled}
								onClick={() => { setMenuOpen(false); onAction(item.pinned ? 'unpin' : 'pin') }}
								className='w-full text-left px-3 py-2 hover:bg-neutral-100 transition-colors cursor-pointer'
							>
								{item.pinned ? 'Убрать отметку «важное»' : 'Отметить как важное'}
							</button>
						</div>
					)}
				</div>

				{/* Кнопка отправки новости в чат с ИИ */}
				<button
					type='button'
					onClick={() => onDiscussWithAi(item)}
					className={cn('btn-ai-mini transition-opacity', item.excluded && 'opacity-60')}
					title='Подготовить резюме по этой новости с ИИ'
				>
					<span className='flex flex-row bg-oko-gradient bg-clip-text text-[12px] text-transparent'>
						AI
					</span>
					<ArrowUpRight className='w-3 h-3 mb-[1.4px] text-[#900013]' />
				</button>
			</div>
		</motion.article>
	)
}

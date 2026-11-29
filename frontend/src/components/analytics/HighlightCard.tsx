import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ArrowUpRight } from 'feather-icons-react'
import { Link } from 'react-router-dom'
import { CLAIM_BLOCK_LABELS, type CardClaim, type ClaimBlock, type HighlightItem, type ImpactStatus } from '@/types/analytics'
import { RelatedSourcesBadge } from '@/components/news/RelatedSourcesBadge'
import { safeExternalUrl } from '@/lib/externalUrl'
import { cn } from '@/lib/utils'
import { CardFeedback } from './CardFeedback'
import { CardEvidence } from './CardEvidence'
import { ClaimList } from './ClaimList'
import { ForwardButton } from './ForwardButton'

const STATUS_MAP: Record<ImpactStatus, { label: string; className: string }> = {
	high_risk: { label: 'высокий риск', className: 'badge-risk' },
	risk: { label: 'риск', className: 'badge-risk' },
	opportunity: { label: 'возможность', className: 'badge-opportunity' },
	unaccounted: { label: 'не учтено', className: 'badge-unaccounted' },
	not_analyzed: { label: 'не учтено', className: 'badge-unaccounted' },
}

const IMPLICIT_KIND: Partial<Record<ClaimBlock, CardClaim['kind']>> = {
	what_happened: 'fact',
	actions: 'ai',
	bank_view: 'bank',
	hypotheses: 'hypothesis',
}

interface HighlightCardProps {
	item: HighlightItem
	index: number
	defaultOpen?: boolean // карточку открыли по ссылке «К разбору» из дайджеста
}

export const HighlightCard = ({ item, defaultOpen = false }: HighlightCardProps) => {
	const [isExpanded, setIsExpanded] = useState(defaultOpen)
	const badge = STATUS_MAP[item.status] ?? STATUS_MAP.high_risk

	const roleView = item.roleView
	const href = safeExternalUrl(item.url)
	const blocks = (Object.keys(CLAIM_BLOCK_LABELS) as ClaimBlock[]).filter(block => item.claims[block].length)
	const hasDetails = Boolean(blocks.length || roleView?.forYou.length || roleView?.actions.length || item.citations.length || item.withoutModel)
	const notice = item.notice ?? (item.withoutModel && !isExpanded ? 'Карточка собрана без модели.' : undefined)

	return (
		<motion.div id={`card-${item.id}`} className={cn('highlight-card scroll-mt-24', defaultOpen && 'ring-2 ring-[#B3261E]/40')}>
			{notice && <p className='mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900'>{notice}</p>}
			{/* Верхняя строка: бейдж статуса + дата */}
			<div className='flex items-center justify-between gap-2 mb-3'>
				<div className='flex flex-wrap items-center gap-1.5'>
					<span className={cn('badge-base', badge.className)}>{item.statusLabel ?? badge.label}</span>
					<RelatedSourcesBadge items={item.sameEvent} />
				</div>
				<span className='badge-base bg-[#EFEFEF] border-none text-[#6C6C6C] text-xs tabular-nums'>
					{item.publishedAt}
				</span>
			</div>

			{/* Заголовок события (из article.title) */}
			<h3 className='text-[17px] font-semibold leading-snug text-[#222224] mb-2'>
				{href ? (
					<a
						href={href}
						target='_blank'
						rel='noopener noreferrer'
						className='no-underline group inline-flex items-baseline gap-1 text-[#222224] hover:text-[#EF3124] transition-colors'
					>
						<span>{item.title}</span>
						<ArrowUpRight className='arrow-icon-txt' />
					</a>
				) : (
					item.title
				)}
			</h3>

			{/* Краткая суть влияния (из article.summary) */}
			<p className='text-sm text-[#222224]/90 leading-relaxed'>
				{item.summary}
			</p>
			{hasDetails && (
				<>
					<AnimatePresence initial={false}>
						{isExpanded && (
							<motion.div
								key='details'
								initial={{ height: 0, opacity: 0 }}
								animate={{ height: 'auto', opacity: 1 }}
								exit={{ height: 0, opacity: 0 }}
								transition={{ duration: 0.3, ease: [0.04, 0.62, 0.23, 0.98] }}
								className='overflow-hidden'
							>
								<div className='pt-4 mt-4 border-t border-neutral-200/80 flex flex-col gap-3'>
									{item.withoutModel && (
										<div><span className='badge-base border-none bg-[#EFEFEF] text-xs text-[#6C6C6C]'>без модели</span></div>
									)}
									{roleView && roleView.forYou.length > 0 && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>Для вас (<span className='lowercase'>{roleView.title}</span>)</h4>
											<ClaimList claims={roleView.forYou} citations={item.citations} implicitKind='ai' />
										</div>
									)}
									{blocks.map(block => (
										<div key={block} className={block === 'bank_view' ? 'detail-box-alfa' : 'detail-box'}>
											<h4 className='font-semibold text-base mb-1.5'>
												{block === 'why_important' && item.status === 'unaccounted' ? 'Почему не учтено' : CLAIM_BLOCK_LABELS[block]}
											</h4>
											<ClaimList
												claims={item.claims[block]}
												citations={item.citations}
												implicitKind={IMPLICIT_KIND[block]}
												bulleted={block === 'actions' || block === 'hypotheses'}
											/>
										</div>
									))}
									{roleView && roleView.actions.length > 0 && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>Рекомендации для вашей роли</h4>
											<ClaimList claims={roleView.actions} citations={item.citations} implicitKind='ai' bulleted />
										</div>
									)}
									<CardEvidence companyFeatures={item.companyFeatures} citations={item.citations} />
									<div className='flex flex-wrap items-center justify-between gap-2'>
										<CardFeedback cardId={item.id} />
									<ForwardButton content={{
										title: item.title,
										summary: roleView?.brief?.summary || roleView?.forYou[0]?.text || item.summary,
										action: roleView?.brief?.action || roleView?.actions[0]?.text || item.claims.actions[0]?.text,
										url: item.url || window.location.origin,
									}} />
										<Link className='text-xs text-[#900013] hover:underline' state={{ autoQuestionId: crypto.randomUUID() }} to={`/ai?${new URLSearchParams({
											contextFeedItemId: item.newsId, title: item.title, cardId: item.id,
											revision: String(item.revision), contextVersion: item.contextVersion,
										})}`}>обсудить с ии ↗</Link>
									</div>
									{item.disclaimer && <p className='text-xs text-neutral-400'>{item.disclaimer}</p>}
								</div>
							</motion.div>
						)}
					</AnimatePresence>

					{/* Кнопка Больше / Меньше */}
					<button
						type='button'
						onClick={() => setIsExpanded(prev => !prev)}
						className='mt-3 inline-flex items-center gap-1 text-sm text-neutral-400 hover:text-neutral-700 transition-colors cursor-pointer select-none'
					>
						<span>{isExpanded ? 'Меньше' : 'Больше'}</span>
						<motion.span
							animate={{ rotate: isExpanded ? 180 : 0 }}
							transition={{ duration: 0.25 }}
							className='inline-flex items-center'
						>
							<ChevronDown className='w-4 h-4' />
						</motion.span>
					</button>
				</>
			)}
		</motion.div>
	)
}

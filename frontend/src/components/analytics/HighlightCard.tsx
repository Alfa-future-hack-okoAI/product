import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ArrowUpRight } from 'feather-icons-react'
import { Link } from 'react-router-dom'
import type { HighlightItem, ImpactStatus } from '@/types/analytics'
import { cn } from '@/lib/utils'
import { CardFeedback } from './CardFeedback'
import { CardEvidence } from './CardEvidence'
import { ClaimList } from './ClaimList'

const STATUS_MAP: Record<ImpactStatus, { label: string; className: string }> = {
	high_risk: { label: 'высокий риск', className: 'badge-risk' },
	risk: { label: 'риск', className: 'badge-risk' },
	opportunity: { label: 'возможность', className: 'badge-opportunity' },
	unaccounted: { label: 'не учтено', className: 'badge-unaccounted' },
	not_analyzed: { label: 'не учтено', className: 'badge-unaccounted' },
}

interface HighlightCardProps {
	item: HighlightItem
	index: number
}

export const HighlightCard = ({ item }: HighlightCardProps) => {
	const [isExpanded, setIsExpanded] = useState(false)
	const badge = STATUS_MAP[item.status] ?? STATUS_MAP.high_risk

	const details = item.details
	const roleView = item.roleView
	const hasDetails = Boolean(
		details &&
		(details.whatHappened?.length > 0 ||
			details.whyImportant?.length > 0 ||
			details.consequences?.length > 0 ||
			details.actions?.length > 0 ||
			details.bankView?.length > 0 ||
			details.hypotheses?.length > 0 ||
			roleView?.forYou.length ||
			roleView?.actions.length ||
			item.generatedBy === 'rules'),
	)

	return (
		<motion.div className='highlight-card'>
			{/* Верхняя строка: бейдж статуса + дата */}
			<div className='flex items-center justify-between gap-2 mb-3'>
				<span className={cn('badge-base', badge.className)}>{badge.label}</span>
				<span className='badge-base bg-[#EFEFEF] border-none text-[#6C6C6C] text-xs tabular-nums'>
					{item.publishedAt}
				</span>
			</div>

			{/* Заголовок события (из article.title) */}
			<h3 className='text-[17px] font-semibold leading-snug text-[#222224] mb-2'>
				{item.url && item.url !== '#' ? (
					<a
						href={item.url}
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
			{/* Раскрывающийся блок с детальной аналитикой из объекта card */}
			{hasDetails && details && (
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
									{item.generatedBy === 'rules' && (
										<div>
											<span className='badge-base bg-[#EFEFEF] border-none text-[#6C6C6C] text-xs'>без модели</span>
										</div>
									)}
									{roleView && roleView.forYou.length > 0 && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>Для вас ({roleView.title})</h4>
											<div className='space-y-1.5 text-sm leading-relaxed'>
												{roleView.forYou.map((claim, index) => <p key={index}>{claim.text}</p>)}
											</div>
										</div>
									)}
									{/* 1. Что случилось (text + quote) */}
									{details.whatHappened?.length > 0 && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>
												что случилось
											</h4>
											<div className='space-y-2.5 text-sm leading-relaxed'>
												{details.whatHappened.map((entry, idx) => (
													<div key={idx} className='space-y-1'>
														<p>{entry.text}</p>
														{entry.quote && (
															<blockquote className='pl-3 border-l-2 border-neutral-300 text-xs text-neutral-500 italic'>
																«{entry.quote}»
															</blockquote>
														)}
													</div>
												))}
											</div>
										</div>
									)}

									{/* 2. Почему важно (массив text) */}
									{details.whyImportant?.length > 0 && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>
												{badge?.label === 'высокий риск' ||
												badge?.label === 'возможность'
													? 'почему важно'
													: 'почему не учтено'}
											</h4>
											<ClaimList claims={item.impactClaims.whyImportant} />
										</div>
									)}

									{/* 3. Последствия (массив text) */}
									{details.consequences?.length > 0 && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>
												последствия
											</h4>
											<ClaimList claims={item.impactClaims.consequences} />
										</div>
									)}

									{/* 4. Что сделать (actions — массив text) */}
									{(details.actions.length > 0 || Boolean(item.roleView?.actions.length)) && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>
												что сделать
											</h4>
											<ul className='list-disc pl-5 space-y-1 text-sm leading-relaxed'>
												{(item.roleView?.actions.length ? item.roleView.actions.map(claim => claim.text) : details.actions).map((action, idx) => (
													<li key={idx}>{action}</li>
												))}
											</ul>
										</div>
									)}

									{/* 5. Позиция Альфа-Банка (bank_view: text + quote) */}
									{details.bankView?.length > 0 && (
										<div className='detail-box-alfa'>
											<h4 className='font-semibold text-base mb-1.5'>
												позиция альфа-банка
											</h4>
											<div className='space-y-2.5 text-sm leading-relaxed'>
												{details.bankView.map((entry, idx) => (
													<div key={idx} className='space-y-1'>
														<p>{entry.text}</p>
														{entry.quote && (
															<blockquote className='pl-3 border-l-2 border-[#EF3124]/40 text-xs text-[#222224]/70 italic'>
																«{entry.quote}»
															</blockquote>
														)}
													</div>
												))}
											</div>
										</div>
									)}

									{/* 6. Гипотезы, не подтверждённые источником (hypotheses — массив text) */}
									{details.hypotheses?.length > 0 && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>
												гипотезы, не подтверждённые источником
											</h4>
											<ul className='list-disc pl-5 space-y-1 text-sm leading-relaxed'>
												{details.hypotheses.map((hyp, idx) => (
													<li key={idx}>{hyp}</li>
												))}
											</ul>
										</div>
									)}
									<CardEvidence companyFeatures={item.companyFeatures} citations={item.citations} />
									<div className='flex flex-wrap items-center justify-between gap-2'>
										<CardFeedback cardId={item.id} />
										<Link className='text-xs text-[#900013] hover:underline' to={`/ai?${new URLSearchParams({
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

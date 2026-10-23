import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'feather-icons-react'
import type { HighlightItem, ImpactStatus } from '@/types/news'
import { cn } from '@/lib/utils'

const STATUS_MAP: Record<ImpactStatus, { label: string; className: string }> = {
	high_risk: { label: 'высокий риск', className: 'badge-risk' },
	opportunity: { label: 'возможность', className: 'badge-opportunity' },
	unaccounted: { label: 'не учтено', className: 'badge-unaccounted' },
	not_analyzed: { label: 'не учтено', className: 'badge-unaccounted' },
}

interface HighlightCardProps {
	item: HighlightItem
}

export const HighlightCard = ({ item }: HighlightCardProps) => {
	const [isExpanded, setIsExpanded] = useState(false)
	const badge = STATUS_MAP[item.status]
	const hasDetails = Boolean(item.details)

	return (
		<div className='highlight-card'>
			{/* Верхняя строка: бейдж статуса + дата */}
			<div className='flex items-center justify-between gap-2 mb-3'>
				<span className={cn('badge-base', badge.className)}>{badge.label}</span>
				<span className='badge-base bg-[#EFEFEF] border-none text-[#6C6C6C] text-xs'>
					{item.publishedAt}
				</span>
			</div>

			{/* Заголовок события */}
			<h3 className='text-[17px] font-semibold leading-snug text-[#222224] mb-2'>
				{item.whatHappened}
			</h3>

			{/* Краткая суть влияния */}
			<p className='text-sm text-[#222224]/90 leading-relaxed'>
				{item.summary}
			</p>

			{/* Если есть детальная аналитика — рендерим раскрывающийся блок, иначе строку "Затрагивает: ..." */}
			{hasDetails && item.details ? (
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
									{/* 1. Что случилось */}
									<div className='detail-box'>
										<h4 className='font-semibold text-base mb-1'>
											что случилось
										</h4>
										<p className='text-sm leading-relaxed'>
											{item.details.whatHappenedFull}
										</p>
									</div>

									{/* 2. Почему важно */}
									<div className='detail-box'>
										<h4 className='font-semibold text-base mb-1'>
											почему важно
										</h4>
										<p className='text-sm leading-relaxed'>
											{item.details.whyImportant}
										</p>
									</div>

									{/* 3. Последствия */}
									<div className='detail-box'>
										<h4 className='font-semibold text-base mb-1'>
											последствия
										</h4>
										<p className='text-sm leading-relaxed'>
											{item.details.consequences}
										</p>
									</div>

									{/* 4. Что сделать */}
									<div className='detail-box'>
										<h4 className='font-semibold text-base mb-1.5'>
											что сделать
										</h4>
										<ul className='list-disc pl-5 space-y-1 text-sm leading-relaxed'>
											{item.details.recommendedActions.map((action, idx) => (
												<li key={idx}>{action}</li>
											))}
										</ul>
									</div>

									{/* 5. Позиция Альфа-Банка (красный акцентный блок) */}
									<div className='detail-box-alfa'>
										<h4 className='font-semibold text-base mb-1'>
											позиция альфа-банка
										</h4>
										<p className='text-sm leading-relaxed'>
											{item.details.bankAssessment.opinion}
										</p>
									</div>

									{/* 6. Гипотезы, не подтверждённые источником */}
									{item.details.reasoningBasis.hypotheses && (
										<div className='detail-box'>
											<h4 className='font-semibold text-base mb-1.5'>
												гипотезы, не подтверждённые источником
											</h4>
											<ul className='list-disc pl-5 space-y-1 text-sm leading-relaxed'>
												{item.details.reasoningBasis.hypotheses.map(
													(hyp, idx) => (
														<li key={idx}>{hyp}</li>
													),
												)}
											</ul>
										</div>
									)}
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
			) : (
				<div className='mt-3 text-sm text-neutral-400'>
					Затрагивает: {item.affectedAreas.join(', ')}
				</div>
			)}
		</div>
	)
}

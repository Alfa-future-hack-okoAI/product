import { AnimatePresence, motion } from 'framer-motion'
import { X, Plus, MessageSquare, Clock, Bookmark } from 'feather-icons-react'

interface AiSidebarDrawerProps {
	isOpen: boolean
	onClose: () => void
}

const HISTORY_STUBS = [
	'Утренний дайджест за 14 октября',
	'Анализ влияния ставки ЦБ 14%',
	'Пересчет маржинальности импорта КНР',
	'Оценка рисков по контрагентам УСН',
]

export const AiSidebarDrawer = ({ isOpen, onClose }: AiSidebarDrawerProps) => {
	return (
		<AnimatePresence>
			{isOpen && (
				<>
					{/* Затемнение фона */}
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2 }}
						onClick={onClose}
						className='fixed inset-0 bg-black/25 backdrop-blur-xs z-40'
					/>

					{/* Боковая панель во всю высоту окна */}
					<motion.aside
						initial={{ x: '-100%' }}
						animate={{ x: 0 }}
						exit={{ x: '-100%' }}
						transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
						className='fixed top-0 left-0 bottom-0 w-80 max-w-[85vw] bg-white z-50 shadow-2xl border-r border-neutral-200/80 p-5 flex flex-col justify-between'
					>
						<div>
							{/* Шапка сайдбара */}
							<div className='flex items-center justify-between mb-6'>
								<span className='text-lg font-semibold text-[#222224]'>
									Око AI
								</span>
								<button
									type='button'
									onClick={onClose}
									className='p-1.5 rounded-xl text-neutral-500 hover:text-[#222224] hover:bg-neutral-100 transition-colors cursor-pointer'
								>
									<X className='w-5 h-5' />
								</button>
							</div>

							{/* Кнопка нового диалога (заглушка) */}
							<button
								type='button'
								onClick={onClose}
								className='w-full py-2.5 px-4 rounded-2xl bg-[#EF3124] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-[#D92B1E] transition-colors cursor-pointer mb-6'
							>
								<Plus className='w-4 h-4' />
								<span>Новый диалог</span>
							</button>

							{/* Заглушки истории диалогов */}
							<div className='text-xs font-medium text-neutral-400 uppercase tracking-wider mb-2.5 px-2'>
								Недавние разборы
							</div>
							<div className='flex flex-col gap-1'>
								{HISTORY_STUBS.map((title, idx) => (
									<button
										key={idx}
										type='button'
										onClick={onClose}
										className='w-full text-left px-3 py-2.5 rounded-xl text-sm text-[#222224] hover:bg-[#F2F3F5] transition-colors flex items-center gap-2.5 cursor-pointer'
									>
										<MessageSquare className='w-4 h-4 text-neutral-400 shrink-0' />
										<span className='truncate'>{title}</span>
									</button>
								))}
							</div>
						</div>

						{/* Нижние кнопки-заглушки */}
						<div className='pt-4 border-t border-neutral-200/80 flex flex-col gap-1'>
							<button
								type='button'
								onClick={onClose}
								className='w-full text-left px-3 py-2 rounded-xl text-sm text-neutral-600 hover:bg-[#F2F3F5] transition-colors flex items-center gap-2.5 cursor-pointer'
							>
								<Bookmark className='w-4 h-4 text-neutral-400' />
								<span>Сохраненные отчеты</span>
							</button>
							<button
								type='button'
								onClick={onClose}
								className='w-full text-left px-3 py-2 rounded-xl text-sm text-neutral-600 hover:bg-[#F2F3F5] transition-colors flex items-center gap-2.5 cursor-pointer'
							>
								<Clock className='w-4 h-4 text-neutral-400' />
								<span>Архив дайджестов</span>
							</button>
						</div>
					</motion.aside>
				</>
			)}
		</AnimatePresence>
	)
}

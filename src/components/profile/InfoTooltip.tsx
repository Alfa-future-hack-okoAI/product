import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Info } from 'feather-icons-react'

interface InfoTooltipProps {
	text: string
}

export const InfoTooltip = ({ text }: InfoTooltipProps) => {
	const [hovered, setHovered] = useState(false)

	return (
		<span
			className='relative inline-flex items-center align-middle'
			onMouseEnter={() => setHovered(true)}
			onMouseLeave={() => setHovered(false)}
		>
			<Info className='w-4 h-4 rounded-full text-[#9D9D9D] cursor-help transition-colors hover:border-[#222224] hover:text-[#222224]'>
				i
			</Info>

			<AnimatePresence>
				{hovered && (
					<motion.span
						initial={{ opacity: 0, y: 4, scale: 0.96 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 4, scale: 0.96 }}
						transition={{ duration: 0.15 }}
						className='absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 w-56 p-2.5 rounded-xl bg-[#222224] text-white text-xs font-normal leading-snug shadow-lg pointer-events-none'
					>
						{text}
						<span className='absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-[#222224]' />
					</motion.span>
				)}
			</AnimatePresence>
		</span>
	)
}

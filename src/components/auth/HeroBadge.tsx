import React from 'react'

interface HeroBadgeProps {
	className?: string
}

export const HeroBadge: React.FC<HeroBadgeProps> = ({ className = '' }) => {
	return (
		<div
			className={`inline-flex flex-col items-end text-[#1E1E1E] text-right text-xs md:text-base whitespace-nowrap font-medium leading-snug ${className}`}
		>
			<div className='hidden sm:block bg-[#E9E9E9] px-2 md:px-5 pt-1 pb-0 rounded-t-[12px]'>
				ии-сервис для поиска значимых событий,
			</div>
			<div className='hidden sm:block bg-[#E9E9E9] px-2 md:px-5 pt-0 pb-1 rounded-[12px] rounded-tr-none -mt-[1px]'>
				рисков и возможностей для вашего бизнеса
			</div>
		</div>
	)
}

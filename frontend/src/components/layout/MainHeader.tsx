import okoLogo from '@/assets/oko-logo.svg'
import { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, TrendingUp, User, Menu, X } from 'feather-icons-react';
import { cn } from '@/lib/utils';
import okoLogoBlack from '@/assets/oko-logo-black.svg';

const NAV_ITEMS = [
	{
		to: '/ai',
		label: 'око ai',
		icon: (
			<img src={okoLogoBlack} alt='oko' className='w-5 h-5 object-contain' />
		),
	},
	{ to: '/feed', label: 'новости', icon: <Zap className='w-5 h-5' /> },
	{
		to: '/analytics',
		label: 'аналитика',
		icon: <TrendingUp className='w-5 h-5' />,
	},
	{
		to: '/profile',
		label: 'личный кабинет',
		icon: <User className='w-5 h-5' />,
	},
]

export const MainHeader = () => {
	const location = useLocation()
	const [openPath, setOpenPath] = useState<string | null>(null)
	const isOpen = openPath === location.pathname
	if (openPath !== null && !isOpen) setOpenPath(null)

	useEffect(() => {
		document.body.style.overflow = isOpen ? 'hidden' : ''
		return () => {
			document.body.style.overflow = ''
		}
	}, [isOpen])
	return (
		<header className='relative w-full z-50 flex items-center justify-between py-6 px-2'>
			<div className='logo-title main-logo-title'>
				<span>АЛЬФА ОКО</span>
				<img src={okoLogo} alt='oko_logo' className='logo-icon' />
			</div>
			{/* Десктопное меню */}
			<nav className='hidden sm:flex items-center gap-1 md:gap-2'>
				{NAV_ITEMS.map(item => (
					<NavLink
						key={item.to}
						to={item.to}
						className={({ isActive }) =>
							cn('nav-pill sm:max-md:gap-1 sm:max-md:px-1.5 sm:max-md:text-sm', isActive ? 'nav-pill-active' : 'nav-pill-inactive')
						}
					>
						{item.icon}
						<span>{item.label}</span>
					</NavLink>
				))}
			</nav>
			{/* Кнопка бургера */}
			<button
				type='button'
				onClick={() => setOpenPath(isOpen ? null : location.pathname)}
				className='p-2 rounded-xl text-[#222224] hover:bg-neutral-100 transition-colors sm:hidden cursor-pointer'
				aria-label='Меню'
			>
				{isOpen ? <X className='w-6 h-6' /> : <Menu className='w-6 h-6' />}
			</button>
			{/* Меню строго под хедером: top-full занимает ровно оставшуюся высоту */}
			<AnimatePresence>
				{isOpen && (
					<motion.div
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: 'calc(100dvh - 100%)' }}
						exit={{ opacity: 0, height: 0 }}
						transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
						className='absolute top-full left-0 right-0 bg-[#F2F3F5] border-t border-neutral-200/60 px-1 py-2 flex flex-col justify-between overflow-y-auto sm:hidden'
					>
						<motion.div className='flex flex-col gap-2.5 bg-[#FBFBFB] border border-[#EFEFEF] rounded-3xl p-2'>
							{NAV_ITEMS.map(item => (
								<NavLink
									key={item.to}
									to={item.to}
									className={({ isActive }) =>
										cn(
											'nav-pill !justify-start w-full py-1 px-2 text-base font-semibold bg-white border border-neutral-200/80',
											isActive
												? 'bg-[#EF3124]/10 border border-[#EF3124]/60'
												: '',
										)
									}
								>
									<span className='shrink-0'>{item.icon}</span>
									<span className='text-lg'>{item.label}</span>
								</NavLink>
							))}
						</motion.div>

						<div className='pt-4 border-t border-neutral-200/80 text-xs text-neutral-400 text-center'>
							альфа око • помощь бизнесу
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</header>
	)
}

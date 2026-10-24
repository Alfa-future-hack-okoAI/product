import { NavLink } from 'react-router-dom'
import { Zap, User, TrendingUp } from 'feather-icons-react'
import { cn } from '@/lib/utils'
import okoLogo from '@/assets/oko-logo.svg'
import okoLogoBlack from '@/assets/oko-logo-black.svg'
export const MainHeader = () => {
	return (
		<header className='w-full flex items-center justify-between py-6 px-2'>
			<div className='logo-title'>
				<span>АЛЬФА</span>
				<div className='logo-title-group'>
					<span>ОКО</span>
					<img src={okoLogo} alt='oko_logo' className='logo-icon' />
				</div>
			</div>
			<nav className='flex items-center gap-2'>
				<NavLink
					to='/ai'
					className={({ isActive }) =>
						cn('nav-pill', isActive ? 'nav-pill-active' : 'nav-pill-inactive')
					}
				>
					<img src={okoLogoBlack} alt='oko' className='w-4' /> око ai
				</NavLink>
				<NavLink
					to='/feed'
					className={({ isActive }) =>
						cn('nav-pill', isActive ? 'nav-pill-active' : 'nav-pill-inactive')
					}
				>
					<Zap className='w-5' /> новости
				</NavLink>
				<NavLink
					to='/analytics'
					className={({ isActive }) =>
						cn('nav-pill', isActive ? 'nav-pill-active' : 'nav-pill-inactive')
					}
				>
					<TrendingUp className='w-5' /> аналитика
				</NavLink>
				<NavLink
					to='/profile'
					className={({ isActive }) =>
						cn('nav-pill', isActive ? 'nav-pill-active' : 'nav-pill-inactive')
					}
				>
					<User className='w-5' /> личный кабинет
				</NavLink>
			</nav>
		</header>
	)
}

import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import okoLogo from '@/assets/oko-logo.svg'
export const MainHeader = () => {
	return (
		<header className='w-full flex items-center justify-between py-4 px-8 border-b bg-white'>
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
					👁️ око ai
				</NavLink>
				<NavLink
					to='/news'
					className={({ isActive }) =>
						cn('nav-pill', isActive ? 'nav-pill-active' : 'nav-pill-inactive')
					}
				>
					⚡ новости и советы
				</NavLink>
				<NavLink
					to='/profile'
					className={({ isActive }) =>
						cn('nav-pill', isActive ? 'nav-pill-active' : 'nav-pill-inactive')
					}
				>
					👤 личный кабинет
				</NavLink>
			</nav>
		</header>
	)
}

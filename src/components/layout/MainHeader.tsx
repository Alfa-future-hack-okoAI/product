import { NavLink } from 'react-router-dom'

export const MainHeader = () => {
	return (
		<header className='w-full flex items-center justify-between py-4 px-8 border-b bg-white'>
			<div className='text-xl font-bold tracking-tight text-neutral-900 flex items-center gap-2'>
				АЛЬФА ОКО <span className='text-red-500'>⦿</span>
			</div>
			<nav className='flex items-center gap-2'>
				<NavLink
					to='/ai'
					className={({ isActive }) =>
						`px-4 py-2 rounded-full text-sm font-medium ${isActive ? 'bg-red-50 text-red-600' : 'text-neutral-600 hover:bg-neutral-50'}`
					}
				>
					👁️ око ai
				</NavLink>
				<NavLink
					to='/news'
					className={({ isActive }) =>
						`px-4 py-2 rounded-full text-sm font-medium ${isActive ? 'bg-red-50 text-red-600' : 'text-neutral-600 hover:bg-neutral-50'}`
					}
				>
					⚡ новости и советы
				</NavLink>
				<NavLink
					to='/profile'
					className={({ isActive }) =>
						`px-4 py-2 rounded-full text-sm font-medium ${isActive ? 'bg-red-50 text-red-600' : 'text-neutral-600 hover:bg-neutral-50'}`
					}
				>
					👤 личный кабинет
				</NavLink>
			</nav>
		</header>
	)
}

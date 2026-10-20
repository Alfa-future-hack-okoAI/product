import { Outlet } from 'react-router-dom'
import { MainHeader } from '../components/layout/MainHeader'
import { Footer } from '../components/layout/Footer'

export const MainLayout = () => {
	return (
		<div className='min-h-screen flex flex-col justify-between bg-[#F4F5F7]'>
			<MainHeader />
			<main className='flex-1 p-6 max-w-7xl w-full mx-auto'>
				<Outlet />
			</main>
			<Footer />
		</div>
	)
}

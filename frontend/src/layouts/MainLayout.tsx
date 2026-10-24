import { Outlet } from 'react-router-dom'
import { MainHeader } from '../components/layout/MainHeader'
import { Footer } from '../components/layout/Footer'

export const MainLayout = () => {
	return (
		<div className='min-h-screen flex flex-col justify-between bg-[#F2F3F5]'>
			<MainHeader />
			<main className='flex-1 w-full mb-8 px-2 lg:px-0'>
				<Outlet />
			</main>
			<Footer />
		</div>
	)
}

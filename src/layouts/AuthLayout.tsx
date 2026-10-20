import { Outlet } from 'react-router-dom'
import { AuthHeader } from '../components/layout/AuthHeader'
import { Footer } from '../components/layout/Footer'

export const AuthLayout = () => {
	return (
		<div className='min-h-screen flex flex-col justify-between bg-[#F8F9FA]'>
			<AuthHeader />
			<main className='flex-1 flex items-center justify-center p-4'>
				<Outlet />
			</main>
			<Footer />
		</div>
	)
}

import { Outlet } from 'react-router-dom'
import { AuthHeader } from '../components/layout/AuthHeader'
import { Footer } from '../components/layout/Footer'

export const AuthLayout = () => {
	return (
		<div className='min-h-screen flex flex-col justify-between'>
			<AuthHeader />
			<main className='min-h-[calc(100vh-180px)] flex-1 flex items-center justify-center p-4'>
				<Outlet />
			</main>
			<Footer />
		</div>
	)
}

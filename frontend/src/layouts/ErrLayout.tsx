import { Outlet } from 'react-router-dom'
import { AuthHeader } from '../components/layout/AuthHeader'

export const ErrLayout = () => {
	return (
		<div className='flex flex-col justify-between'>
			<AuthHeader />
			<main className='flex-1 w-full px-2 lg:px-0'>
				<Outlet />
			</main>
		</div>
	)
}

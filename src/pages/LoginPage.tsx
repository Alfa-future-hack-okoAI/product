import { useNavigate } from 'react-router-dom'

export const LoginPage = () => {
	const navigate = useNavigate()

	return (
		<div className='bg-white p-8 rounded-3xl shadow-sm border border-neutral-200 w-full max-w-md text-center'>
			<h1 className='text-xl font-bold mb-6'>ВХОД</h1>
			<p className='text-sm text-neutral-500 mb-6'>
				Здесь будет форма входа с макета
			</p>
			<button
				onClick={() => navigate('/news')}
				className='w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl transition'
			>
				Войти (Демо-переход)
			</button>
		</div>
	)
}

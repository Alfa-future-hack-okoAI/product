import { Link } from 'react-router-dom'

export const NotFoundPage = () => {
	return (
		<div className='min-h-[60vh] flex flex-col items-center justify-center p-4 select-none'>
			<div className='flex flex-col items-center text-center'>
				{/* 404 с жестким черным сдвигом вправо-вниз как на логотипе */}
				<div className='relative inline-block leading-none'>
					{/* Черный задний слой */}
					<span
						aria-hidden='true'
						className='text-8xl sm:text-9xl md:text-[160px] font-black tracking-tight text-[#222224] absolute left-2 top-2'
					>
						404
					</span>

					{/* Красный передний слой */}
					<h1 className='text-8xl sm:text-9xl md:text-[160px] font-black tracking-tight text-[#EF3124] relative z-10'>
						404
					</h1>
				</div>

				{/* Подпись снизу */}
				<p className='text-lg sm:text-xl font-medium text-[#222224] mt-5'>
					страница не найдена
				</p>

				{/* Кнопка возврата в личный кабинет */}
				<Link
					to='/profile'
					className='mt-6 px-5 py-2.5 rounded-xl border border-neutral-300 text-sm font-medium text-[#222224] hover:border-[#EF3124] hover:text-[#EF3124] transition-colors'
				>
					вернуться в личный кабинет
				</Link>
			</div>
		</div>
	)
}

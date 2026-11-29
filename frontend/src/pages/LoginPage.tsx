import { useNavigate, useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import { SESSION_EXPIRED_KEY } from '@/services/apiClient'
import { isAxiosError } from 'axios'
import { Field, FieldLabel } from '@/components/ui/field'
import { loginUser } from '@/services/profileService'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { ALFA_DASHBOARD_PATH, ALFA_ENTRY_PATH } from '@/constants/alfaIntegration'

export const LoginPage = () => {
	const [phone_number, setPhone] = useState('')
	const [password, setPassword] = useState('')
	const [isLoading, setIsLoading] = useState(false)

	const navigate = useNavigate()
	const [searchParams] = useSearchParams()
	// Сессия истекла (apiClient.logout): объяснить и после входа вернуть на прежнюю страницу
	const [returnTo] = useState(() => sessionStorage.getItem(SESSION_EXPIRED_KEY))

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		setIsLoading(true)

		try {
			await loginUser(phone_number, password)
			sessionStorage.removeItem(SESSION_EXPIRED_KEY)
			const from = searchParams.get('from')
			if (from === 'alfa-dashboard') {
				window.location.replace(ALFA_DASHBOARD_PATH)
				return
			}
			navigate(from === 'alfa' ? ALFA_ENTRY_PATH : returnTo || '/profile')
		} catch (err) {
			console.error('Ошибка авторизации:', err)
			const detail = isAxiosError(err) ? err.response?.data?.detail : undefined

			toast.error('Ошибка входа', {
				description:
					typeof detail === 'string'
						? detail
						: 'Неверный номер телефона или пароль',
			})
		} finally {
			setIsLoading(false)
		}
	}

	return (
		<div className='flex flex-col bg-white px-8 py-16 rounded-3xl gap-8 border border-[#FFFFFF] w-full max-w-xl text-center'>
			<div>
				<h1 className='text-[36px] font-bold'>вход</h1>
				{returnTo && (
					<p role='status' className='mt-2 text-[16px] text-[#6B6B6B]'>
						Сессия истекла. Войдите снова — откроется страница, на которой вы были.
					</p>
				)}
				<form onSubmit={handleSubmit} className='flex flex-col gap-4 mt-4'>
					<div className='flex flex-col gap-2'>
						<Field className='gap-0'>
							<FieldLabel htmlFor='input-field-phone' className='text-[16px]'>
								мобильный телефон
							</FieldLabel>
							<Input
								className='input-styles rounded-xl'
								id='input-field-phone'
								required
								value={phone_number}
								onChange={e => setPhone(e.target.value)}
								placeholder='+79630771567'
							/>
						</Field>
						<Field className='gap-0'>
							<FieldLabel
								htmlFor='input-field-password'
								className='text-[16px]'
							>
								пароль
							</FieldLabel>
							<Input
								className='input-styles rounded-xl'
								id='input-field-password'
								required
								value={password}
								onChange={e => setPassword(e.target.value)}
								type='password'
								placeholder='Пароль должен содержать не менее 8 символов'
							/>
						</Field>
					</div>
					<div className='flex flex-col gap-2'>
						<button
							type='submit'
							disabled={isLoading}
							className='w-full button-outline text-[16px] font-normal rounded-xl'
						>
							{isLoading ? 'Проверка данных...' : 'Войти'}
						</button>{' '}
						<button
							onClick={() => navigate('/news')}
							type='button'
							disabled
							className='w-full -mt-1 max-h-none min-h-11 py-2.5 px-4 button-filled text-center text-[16px] font-normal rounded-xl opacity-50 cursor-not-allowed'
						>
							<span className='hidden sm:inline'>Еще нет аккаунта?&nbsp;</span>
							<span>Зарегистрироваться</span>
						</button>
						<p className='text-sm text-neutral-500 leading-tight text-[12px]'>
							При входе вы соглашаетесь на обработку
							<br />
							<a
								href='https://alfainvest.alfabank.ru/invest/s3/static/adir-minio-content-platform-files-prod/UserAgreementV3.pdf'
								target='_blank'
								rel='noopener noreferrer'
								className='link-underlined'
							>
								персональных данных
							</a>
						</p>
					</div>
				</form>
			</div>
		</div>
	)
}

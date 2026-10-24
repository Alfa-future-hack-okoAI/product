import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { login } from '@/services/authService'

export const LoginPage = () => {
	const navigate = useNavigate()
	const [phone, setPhone] = useState('')
	const [password, setPassword] = useState('')
	const [error, setError] = useState<string | null>(null)
	const [isLoading, setIsLoading] = useState(false)

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault()
		setError(null)
		setIsLoading(true)
		try {
			await login(phone, password)
			navigate('/feed')
		} catch (err) {
			// 401 — неверный телефон или пароль; остальное — сервис недоступен
			setError(
				axios.isAxiosError(err) && err.response?.status === 401
					? 'Неверный телефон или пароль'
					: 'Сервис входа недоступен, попробуйте позже',
			)
		} finally {
			setIsLoading(false)
		}
	}

	return (
		<form
			onSubmit={handleSubmit}
			className='flex flex-col bg-white px-8 py-16 rounded-3xl gap-8 border border-[#FFFFFF] w-full max-w-xl text-center'
		>
			<div className='flex flex-col gap-4'>
				<h1 className='text-[36px] font-bold'>вход</h1>
				<div className='flex flex-col gap-2'>
					<Field className='gap-0'>
						<FieldLabel htmlFor='input-field-phone' className='text-[16px]'>
							мобильный телефон
						</FieldLabel>
						<Input
							className='input-styles rounded-xl'
							id='input-field-phone'
							placeholder='+79630771567'
							autoComplete='username'
							value={phone}
							onChange={e => setPhone(e.target.value)}
						/>
					</Field>
					<Field className='gap-0'>
						<FieldLabel htmlFor='input-field-password' className='text-[16px]'>
							пароль
						</FieldLabel>
						<Input
							className='input-styles rounded-xl'
							id='input-field-password'
							type='password'
							placeholder='Пароль должен содержать не менее 8 символов'
							autoComplete='current-password'
							value={password}
							onChange={e => setPassword(e.target.value)}
						/>
					</Field>
				</div>
			</div>
			<div className='flex flex-col gap-2'>
				{error && (
					<p role='alert' className='text-sm text-[#EF3124]'>
						{error}
					</p>
				)}
				<button
					type='submit'
					disabled={isLoading || !phone || !password}
					className='w-full button-outline text-[16px] font-normal rounded-xl disabled:opacity-50'
				>
					{isLoading ? 'Входим…' : 'Войти'}
				</button>
				{/* Регистрации в Account-Service нет: пользователи загружены из данных
				    организаторов, пароли — в fixtures/generated/users_credentials.csv */}
				<p className='text-xs text-neutral-500'>
					Демо-стенд: телефон и пароль пользователя — в файле
					Account-Service/fixtures/generated/users_credentials.csv
				</p>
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
	)
}

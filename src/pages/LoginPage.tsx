import { useNavigate } from 'react-router-dom'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
export const LoginPage = () => {
	const navigate = useNavigate()

	return (
		<div className='flex flex-col bg-white px-8 py-16 rounded-3xl gap-8 border border-[#FFFFFF] w-full max-w-xl text-center'>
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
						/>
					</Field>
				</div>
			</div>
			<div className='flex flex-col gap-2'>
				<button
					onClick={() => navigate('/feed')}
					className='w-full button-outline text-[16px] font-normal rounded-xl'
				>
					Войти
				</button>{' '}
				<button
					onClick={() => navigate('/news')}
					className='w-full py-2.5 px-4 button-filled text-[16px] font-normal rounded-xl'
				>
					Еще нет аккаунта? Зарегистрироваться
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
		</div>
	)
}

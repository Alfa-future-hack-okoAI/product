import okoLogo from '@/assets/oko-logo.svg'
import {HeroBadge} from '@/components/auth/HeroBadge.tsx'
export const AuthHeader = () => {
	return (
		<header className='w-full flex items-center justify-between py-6 px-2'>
			<div className='logo-title'>
				<span>АЛЬФА</span>
				<div className='logo-title-group'>
					<span>ОКО</span>
					<img src={okoLogo} alt='oko_logo' className='logo-icon' />
				</div>
			</div>
			<HeroBadge />
		</header>
	)
}

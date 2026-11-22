import okoLogo from '@/assets/oko-logo.svg'
import { DisclaimerModal } from '../modals/DisclaimerModal'
import { NotFinRecModal } from '../modals/NotFinRecModal'

export const Footer = () => {
	return (
		<footer className='w-full bg-[#161616] text-neutral-400 py-6 px-8 rounded-t-[20px]'>
			<div className='footer-container'>
				<div className='flex items-center gap-2 font-bold text-white '>
					<span className='font-logo text-[20px] tracking-wide'>АЛЬФА ОКО</span>
					<img src={okoLogo} alt='oko logo' className='w-[18px]' />
				</div>
				<p className='footer-text'>
					© 2001-2026. АО «Альфа-Банк», официальный сайт. Генеральная лицензия
					Банка России № 1326 от 16 января 2015 г. АО «Альфа-Банк» является
					участником системы обязательного страхования вкладов. Информация о
					процентных ставках по договорам банковского вклада с физическими
					лицами. Центр раскрытия корпоративной информации. Раскрытие информации
					профессионального участника рынка ценных бумаг. Информация о лицах,
					под контролем либо значительным влиянием которых находится Банк. Ул.
					Каланчевская, 27, Москва, 107078.
				</p>
				<p className='footer-text'>
					АО «Альфа‑Банк» является оператором по обработке персональных данных.
					Подробная информация о принимаемых мерах при обработке персональных
					данных отражена в Политике в отношении обработки персональных данных.
				</p>
				<p className='footer-text'>
					АО «Альфа‑Банк» использует файлы «cookie» для улучшения
					пользовательского опыта на веб-сайте, в том числе с использованием
					метрических программ Альфа‑Метрика, Яндекс.Метрика. Вы можете
					ограничить их использование в своём браузере.
				</p>
				<p className='footer-text'>
					На информационном ресурсе применяются рекомендательные технологии.
				</p>
				<hr></hr>
				<div className='text-sm flex gap-4'>
					<DisclaimerModal/>
					<NotFinRecModal/>
				</div>
			</div>
		</footer>
	)
}

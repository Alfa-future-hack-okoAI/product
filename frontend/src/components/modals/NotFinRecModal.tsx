import { useState } from 'react'
import { ModalDesktop } from '@alfalab/core-components-modal/desktop'

export const NotFinRecModal = () => {
  const [isOpen, setIsOpen] = useState(false)

  const handleOpen = () => setIsOpen(true)
  const handleClose = () => setIsOpen(false)

  return (
		<>
			{/* Кликабельный текст */}
			<p
				onClick={handleOpen}
				className='link-underlined cursor-pointer text-sm text-neutral-500 hover:text-neutral-600 underline underline-offset-4 transition-colors'
			>
				Не является индивидуальной финансовой рекомендацией
			</p>

			{/* Модальное окно */}
			<ModalDesktop open={isOpen} onClose={handleClose} size={800}>
				<ModalDesktop.Header hasCloser sticky title='Дисклеймер' />
				<ModalDesktop.Content>
					<div className='text-sm text-neutral-600 space-y-2 py-2'>
						<p>
							Информация, представленная в сервисе «Альфа Око», носит
							исключительно аналитический характер и не является индивидуальной
							инвестиционной рекомендацией.
						</p>
						<p>
							Решения принимаются пользователем самостоятельно на основе
							собственного анализа рисков.
						</p>
					</div>
				</ModalDesktop.Content>
			</ModalDesktop>
		</>
	)
}

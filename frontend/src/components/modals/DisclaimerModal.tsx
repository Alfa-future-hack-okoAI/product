import { useState } from 'react'
import { ModalDesktop } from '@alfalab/core-components-modal/desktop'

export const DisclaimerModal = () => {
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
				Дисклеймер
			</p>

			{/* Модальное окно */}
			<ModalDesktop open={isOpen} onClose={handleClose} size={800}>
				<ModalDesktop.Header hasCloser sticky title='Дисклеймер' />
				<ModalDesktop.Content>
					<div className='text-sm text-neutral-600 space-y-2 py-2 gap-4 flex flex-col'>
						<p>
							Все опубликованные материалы распространяются в информационных
							целях. Мнения и суждения могут быть предназначены не для всех
							получателей и могут быть изменены. Информация получена из надёжных
							источников, но Альфа‑Банк не несёт ответственности, если эта
							информация окажется неточной, неполной или недостоверной.
							Распространение опубликованных материалов не является
							деятельностью по инвестиционному консультированию или
							индивидуальной инвестиционной рекомендацией, а упомянутые
							финансовые инструменты и услуги могут вам не подойти.
						</p>
						<p>
							Предоставленная информация не является побуждением к заключению
							сделки, прогнозом событий, инвестиционным анализом или
							профессиональным советом и не имеет целью рекламу. Информация о
							доходности является предположением.
						</p>
						<p>
							Результаты инвестиций в прошлом не определяют результаты в
							будущем. Изменения курса иностранной валюты могут вызвать
							дополнительное уменьшение или увеличение стоимости инвестиций.
							Альфа‑Банк не даёт гарантий или заверений и не принимает
							какой-либо ответственности в отношении финансовых результатов,
							которые могут быть получены на основании использования информации.
						</p>
					</div>
				</ModalDesktop.Content>
			</ModalDesktop>
		</>
	)
}

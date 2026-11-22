import { useState } from 'react'
import { ModalDesktop } from '@alfalab/core-components-modal/desktop'

export const AiAboutModal = () => {
  const [isOpen, setIsOpen] = useState(false)

  const handleOpen = () => setIsOpen(true)
  const handleClose = () => setIsOpen(false)

  return (
		<>
			{/* Кликабельный текст */}
			<p
				onClick={handleOpen}
				className='link-underlined cursor-pointer text-neutral-400 text-xs hover:text-neutral-600 underline underline-offset-4 transition-colors'
			>
				различных ии-моделей
			</p>

			{/* Модальное окно */}
			<ModalDesktop open={isOpen} onClose={handleClose} size={800}>
				<ModalDesktop.Header hasCloser sticky title='Как работает Око AI' />
				<ModalDesktop.Content>
					<div className='text-sm text-neutral-600 space-y-2 py-2 gap-4 flex flex-col'>
						<p>
							Око AI отвечает на вопросы о новостях из вашей ленты и о том, что
							они значат для вашей компании. Каждое утверждение в ответе
							опирается на источник: новость [N…] или отчёт аналитиков
							Альфа-Банка [B…]. Нажмите на метку, чтобы увидеть цитату.
						</p>
						<p className='font-semibold'>Из чего собран ответ</p>
						<p>
							<p>
								- Новости, которые сервис собрал и разобрал для вашей ленты.
							</p>
							<p>
								- Отчёты Альфа-Банка: 9 аналитических отчётов. Позиция банка
								приводится дословной цитатой с датой отчёта.
							</p>
							<p>
								- Профиль компании: отрасль, выручка, долг, валютные операции.
								По нему ИИ объясняет, как событие касается именно вас.
							</p>
						</p>
						<p className='font-semibold'>Модели</p>
						<p>
							Открытые языковые модели, у каждой своя задача:
							<p>
								- Qwen 3.6 (35B) — понимает вопрос и пишет ответ в чате;
								оценивает, насколько новость важна;
							</p>
							<p>- Gemma 4 (26B) — достаёт из новости факты и цифры;</p>
							<p>
								- GLM 5.3 Flash — пишет карточку события для вашей компании;
							</p>
							<p>
								- DeepSeek V4.1 Flash — проверяет карточку: есть ли у каждого
								утверждения источник и не выдуманы ли числа.
							</p>
						</p>
						<p className='font-semibold'>Что умеет чат</p>
						<p>
							<p>- Отвечать на вопросы о событиях, ставке, курсах, отраслях.</p>
							<p>
								- Менять ленту по просьбе: например, «не показывай спорт» или
								«больше про ставку». Изменение применяется только после вашего
								подтверждения.
							</p>
							<p>- Уточнять данные о компании.</p>
						</p>
						<p className='font-semibold'>Важно</p>
						<p>
							Материал носит информационный характер и не является
							индивидуальной инвестиционной рекомендацией. Выводы сформированы
							моделью и не являются официальной позицией Альфа-Банка.
						</p>
					</div>
				</ModalDesktop.Content>
			</ModalDesktop>
		</>
	)
}

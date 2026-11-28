import { useState } from 'react'
import { Link } from 'react-router-dom'
import { forwardHref, forwardText, loadContacts, type ForwardContent } from '@/services/contacts'

// «Переслать ответственному»: список сохранённых в кабинете контактов; нажатие открывает письмо или SMS
// с готовым текстом. На телефоне есть и «Другое приложение» — системное меню «Поделиться» (мессенджеры).
export const ForwardButton = ({ content }: { content: ForwardContent }) => {
	const [open, setOpen] = useState(false)
	const contacts = open ? loadContacts() : []
	const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

	const share = async () => {
		try {
			await navigator.share({ title: content.title, text: forwardText({ ...content, url: '' }), url: content.url })
		} catch {
			// пользователь закрыл меню — ничего не делаем
		}
	}

	return (
		<div className='relative'>
			<button type='button' onClick={() => setOpen(v => !v)} className='text-xs text-[#900013] hover:underline'>
				переслать ответственному
			</button>
			{open && (
				<div className='absolute right-0 z-10 mt-1 w-64 rounded-xl border border-neutral-100 bg-white p-2 text-xs shadow-lg'>
					{contacts.length === 0 && (
						<p className='px-2 py-1 text-neutral-500'>
							Контактов пока нет. <Link to='/profile#contacts' className='text-[#900013] hover:underline'>Добавить в кабинете</Link>
						</p>
					)}
					{contacts.map(contact => (
						<a key={contact.id} href={forwardHref(contact, content)} onClick={() => setOpen(false)}
							className='block rounded-lg px-2 py-1.5 hover:bg-neutral-50'>
							<span className='font-medium text-[#222224]'>{contact.name}</span>
							<span className='ml-1 text-neutral-400'>{contact.address}</span>
						</a>
					))}
					{canShare && (
						<button type='button' onClick={() => { setOpen(false); void share() }}
							className='block w-full rounded-lg px-2 py-1.5 text-left text-neutral-600 hover:bg-neutral-50'>
							Другое приложение…
						</button>
					)}
				</div>
			)}
		</div>
	)
}

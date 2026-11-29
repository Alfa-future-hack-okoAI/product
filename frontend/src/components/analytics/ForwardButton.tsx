import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadContactsForCurrentUser } from '@/services/contactService'
import { forwardHref, forwardText, type Contact, type ForwardContent } from '@/services/contacts'

// «Переслать ответственному»: список сохранённых в кабинете контактов; нажатие открывает письмо или SMS
// с готовым текстом. На телефоне есть и «Другое приложение» — системное меню «Поделиться» (мессенджеры).
export const ForwardButton = ({ content }: { content: ForwardContent }) => {
	const [open, setOpen] = useState(false)
	const [contacts, setContacts] = useState<Contact[]>([])
	const [isLoading, setIsLoading] = useState(false)
	const [error, setError] = useState('')
	const [reload, setReload] = useState(0)
	const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
	const contactsPath = import.meta.env.VITE_ALFA_SPLIT_FRONTEND === 'true'
		? '/alfa/product-profile#contacts'
		: '/profile#contacts'

	useEffect(() => {
		if (!open) return
		const controller = new AbortController()
		let active = true
		loadContactsForCurrentUser(controller.signal)
			.then(result => { if (active) setContacts(result.contacts) })
			.catch(cause => {
				if (active && !controller.signal.aborted) {
					setError(cause instanceof Error ? cause.message : 'Не удалось загрузить контакты.')
				}
			})
			.finally(() => { if (active) setIsLoading(false) })
		return () => {
			active = false
			controller.abort()
		}
	}, [open, reload])

	const toggleOpen = () => {
		if (open) {
			setOpen(false)
			setIsLoading(false)
			return
		}
		setContacts([])
		setError('')
		setIsLoading(true)
		setOpen(true)
	}

	const retryLoad = () => {
		setContacts([])
		setError('')
		setIsLoading(true)
		setReload(value => value + 1)
	}

	const share = async () => {
		try {
			await navigator.share({ title: content.title, text: forwardText({ ...content, url: '' }), url: content.url })
		} catch {
			// пользователь закрыл меню — ничего не делаем
		}
	}

	return (
		<div className='relative'>
			<button type='button' onClick={toggleOpen} className='text-xs text-[#900013] hover:underline'>
				переслать ответственному
			</button>
			{open && (
				<div className='absolute right-0 z-10 mt-1 w-64 rounded-xl border border-neutral-100 bg-white p-2 text-xs shadow-lg'>
					{isLoading && <p role='status' className='px-2 py-1 text-neutral-500'>Загружаем контакты…</p>}
					{error && (
						<div role='alert' className='px-2 py-1 text-[#900013]'>
							<p>{error}</p>
							<button type='button' onClick={retryLoad} className='mt-1 underline'>Повторить</button>
						</div>
					)}
					{!isLoading && !error && contacts.length === 0 && (
						<p className='px-2 py-1 text-neutral-500'>
							Контактов пока нет. <Link to={contactsPath} className='text-[#900013] hover:underline'>Добавить в кабинете</Link>
						</p>
					)}
					{contacts.map(contact => (
						<a key={contact.id} href={forwardHref(contact, content)} onClick={() => setOpen(false)}
							className='block rounded-lg px-2 py-1.5 hover:bg-neutral-50'>
							<span className='font-medium text-[#222224]'>{contact.name}</span>
							<span className='ml-1 text-neutral-400'>{contact.address}</span>
						</a>
					))}
					{error && <Link to={contactsPath} className='block rounded-lg px-2 py-1.5 text-[#900013] hover:underline'>Открыть кабинет контактов</Link>}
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

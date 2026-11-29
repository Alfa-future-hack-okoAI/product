import { useEffect, useState } from 'react'
import { addContact, deleteContact, loadContactsForCurrentUser } from '@/services/contactService'
import { isEmail, isPhone, type Contact } from '@/services/contacts'

// Кабинет: кому пересылать карточки («переслать ответственному» на карточке)
export const ContactsSection = () => {
	const [contacts, setContacts] = useState<Contact[]>([])
	const [userId, setUserId] = useState<string | null>(null)
	const [isLoading, setIsLoading] = useState(true)
	const [error, setError] = useState('')
	const [reload, setReload] = useState(0)
	const [isSaving, setIsSaving] = useState(false)
	const [pendingAdd, setPendingAdd] = useState<{ userId: string; contact: Contact } | null>(null)
	const [name, setName] = useState('')
	const [address, setAddress] = useState('')
	const trimmedName = name.trim()
	const trimmedAddress = address.trim()
	const valid = trimmedName.length > 0 && trimmedName.length <= 120 && trimmedAddress.length > 0 &&
		trimmedAddress.length <= 254 && (isEmail(trimmedAddress) || isPhone(trimmedAddress))

	useEffect(() => {
		const controller = new AbortController()
		let active = true
		loadContactsForCurrentUser(controller.signal)
			.then(result => {
				if (!active) return
				setUserId(result.userId)
				setContacts(result.contacts)
			})
			.catch(cause => {
				if (!active || controller.signal.aborted) return
				setError(cause instanceof Error ? cause.message : 'Не удалось загрузить контакты.')
			})
			.finally(() => { if (active) setIsLoading(false) })
		return () => {
			active = false
			controller.abort()
		}
	}, [reload])

	const retryLoad = () => {
		setIsLoading(true)
		setError('')
		setUserId(null)
		setContacts([])
		setReload(value => value + 1)
	}

	const add = async (event: React.FormEvent) => {
		event.preventDefault()
		if (!valid || !userId || isSaving) return
		setIsSaving(true)
		setError('')
		const contact = pendingAdd?.userId === userId && pendingAdd.contact.name === trimmedName && pendingAdd.contact.address === trimmedAddress
			? pendingAdd.contact
			: { id: crypto.randomUUID(), name: trimmedName, address: trimmedAddress }
		setPendingAdd({ userId, contact })
		try {
			const saved = await addContact(contact, userId)
			setContacts(current => [...current, saved])
			setPendingAdd(null)
			setName('')
			setAddress('')
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : 'Не удалось сохранить контакт.')
		} finally {
			setIsSaving(false)
		}
	}

	const remove = async (contactId: string) => {
		if (!userId || isSaving) return
		setIsSaving(true)
		setError('')
		try {
			await deleteContact(contactId, userId)
			setContacts(current => current.filter(contact => contact.id !== contactId))
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : 'Не удалось удалить контакт.')
		} finally {
			setIsSaving(false)
		}
	}

	return (
		<section id='contacts' className='bg-white rounded-3xl p-6 border border-neutral-100 space-y-4'>
			<div>
				<h2 className='text-[19px] font-semibold text-[#222224]'>Кому пересылать карточки</h2>
				<p className='text-sm text-neutral-500'>
					Бухгалтер, юрист, финансовый директор — на карточке появится «переслать ответственному».
					Контакты хранятся в вашем аккаунте.
				</p>
			</div>
			{isLoading ? (
				<p role='status' className='text-sm text-neutral-500'>Загружаем контакты…</p>
			) : error && !userId ? (
				<div role='alert' className='flex items-center gap-3 text-sm text-[#900013]'>
					<span>{error}</span>
					<button type='button' onClick={retryLoad} className='underline'>Повторить</button>
				</div>
			) : (
				<>
					{error && <p role='alert' className='text-sm text-[#900013]'>{error}</p>}
					{contacts.length > 0 && (
						<ul className='space-y-2'>
							{contacts.map(contact => (
								<li key={contact.id} className='flex items-center justify-between gap-3 text-sm'>
									<span><span className='font-medium'>{contact.name}</span> <span className='text-neutral-500'>{contact.address}</span></span>
									<button type='button' onClick={() => void remove(contact.id)} disabled={isSaving}
										className='text-xs text-neutral-400 hover:text-[#900013] disabled:opacity-50'>удалить</button>
								</li>
							))}
						</ul>
					)}
					<form onSubmit={add} className='flex flex-wrap gap-2'>
						<input value={name} onChange={e => setName(e.target.value)} disabled={isSaving} placeholder='Имя или роль'
							className='flex-1 min-w-36 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400' />
						<input value={address} onChange={e => setAddress(e.target.value)} disabled={isSaving} placeholder='Почта или телефон'
							className='flex-1 min-w-44 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400' />
						<button type='submit' disabled={!valid || isSaving} className='filter-tab filter-tab-active text-sm disabled:opacity-50'>Добавить</button>
					</form>
				</>
			)}
		</section>
	)
}

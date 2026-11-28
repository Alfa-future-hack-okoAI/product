import { useState } from 'react'
import { isEmail, isPhone, loadContacts, saveContacts, type Contact } from '@/services/contacts'

// Кабинет: кому пересылать карточки («переслать ответственному» на карточке)
export const ContactsSection = () => {
	const [contacts, setContacts] = useState<Contact[]>(loadContacts)
	const [name, setName] = useState('')
	const [address, setAddress] = useState('')
	const valid = name.trim() && (isEmail(address) || isPhone(address))

	const update = (next: Contact[]) => {
		setContacts(next)
		saveContacts(next)
	}

	const add = (event: React.FormEvent) => {
		event.preventDefault()
		if (!valid) return
		update([...contacts, { id: crypto.randomUUID(), name: name.trim(), address: address.trim() }])
		setName('')
		setAddress('')
	}

	return (
		<section id='contacts' className='bg-white rounded-3xl p-6 border border-neutral-100 space-y-4'>
			<div>
				<h2 className='text-[19px] font-semibold text-[#222224]'>Кому пересылать карточки</h2>
				<p className='text-sm text-neutral-500'>
					Бухгалтер, юрист, финансовый директор — на карточке появится «переслать ответственному».
					Контакты хранятся в этом браузере.
				</p>
			</div>
			{contacts.length > 0 && (
				<ul className='space-y-2'>
					{contacts.map(contact => (
						<li key={contact.id} className='flex items-center justify-between gap-3 text-sm'>
							<span><span className='font-medium'>{contact.name}</span> <span className='text-neutral-500'>{contact.address}</span></span>
							<button type='button' onClick={() => update(contacts.filter(c => c.id !== contact.id))}
								className='text-xs text-neutral-400 hover:text-[#900013]'>удалить</button>
						</li>
					))}
				</ul>
			)}
			<form onSubmit={add} className='flex flex-wrap gap-2'>
				<input value={name} onChange={e => setName(e.target.value)} placeholder='Имя или роль'
					className='flex-1 min-w-36 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400' />
				<input value={address} onChange={e => setAddress(e.target.value)} placeholder='Почта или телефон'
					className='flex-1 min-w-44 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-neutral-400' />
				<button type='submit' disabled={!valid} className='filter-tab filter-tab-active text-sm disabled:opacity-50'>Добавить</button>
			</form>
		</section>
	)
}

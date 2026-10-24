import { useState, useRef, useEffect } from 'react'
import {
	MoreHorizontal,
	ChevronDown,
	Edit2,
	LogOut,
	Plus,
} from 'feather-icons-react'
import type {
	ActiveCompanyDetails,
	AvailableCompanyItem,
	UserProfile,
} from '@/types/profile'
import { cn } from '@/lib/utils'
import { logout } from '@/services/authService'

interface ProfileHeaderCardsProps {
	user: UserProfile
	activeCompany: ActiveCompanyDetails
	availableCompanies: AvailableCompanyItem[]
	onSelectCompany: (companyId: string) => void
}

export const ProfileHeaderCards = ({
	user,
	activeCompany,
	availableCompanies,
	onSelectCompany,
}: ProfileHeaderCardsProps) => {
	const [menuOpen, setMenuOpen] = useState(false)
	const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false)

	const menuRef = useRef<HTMLDivElement>(null)
	const dropdownRef = useRef<HTMLDivElement>(null)

	const hasMultipleCompanies = availableCompanies.length > 1

	useEffect(() => {
		const handleOutside = (e: MouseEvent) => {
			if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
				setMenuOpen(false)
			}
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(e.target as Node)
			) {
				setCompanyDropdownOpen(false)
			}
		}
		document.addEventListener('mousedown', handleOutside)
		return () => document.removeEventListener('mousedown', handleOutside)
	}, [])

	return (
		<div className='grid grid-cols-1 lg:grid-cols-12 gap-4'>
			{/* Левая карточка: Компания (7 колонок из 12) */}
			<div className='profile-card lg:col-span-7 relative'>
				{/* Верхняя строка: Название + Меню ••• и стрелка (если компаний > 1) */}
				<div className='flex items-start justify-between gap-3'>
					<div className='relative' ref={dropdownRef}>
						<div
							onClick={() => {
								if (hasMultipleCompanies) setCompanyDropdownOpen(p => !p)
							}}
							className={cn(
								'inline-flex items-center gap-2',
								hasMultipleCompanies && 'cursor-pointer group',
							)}
						>
							<h1 className='text-xl font-semibold text-[#222224] group-hover:text-[#EF3124] transition-colors'>
								{activeCompany.name}
							</h1>
						</div>

						{/* Выпадающий список компаний (если у юзера > 1 компании) */}
						{hasMultipleCompanies && companyDropdownOpen && (
							<div className='absolute left-0 top-9 z-30 w-80 rounded-2xl bg-white shadow-xl border border-neutral-200/80 py-1.5 text-sm'>
								{availableCompanies.map(comp => (
									<button
										key={comp.id}
										type='button'
										onClick={() => {
											onSelectCompany(comp.id)
											setCompanyDropdownOpen(false)
										}}
										className={cn(
											'w-full text-left px-4 py-2 hover:bg-neutral-100 transition-colors flex flex-col cursor-pointer',
											comp.id === activeCompany.id &&
												'bg-[#FFF0EF]/60 text-[#EF3124]',
										)}
									>
										<span className='font-medium'>{comp.name}</span>
										<span className='text-xs text-neutral-400'>
											ID {comp.inn}
										</span>
									</button>
								))}
							</div>
						)}
					</div>

					{/* Правый верхний угол: три точки + стрелка переключения */}
					<div className='flex flex-col items-end gap-1 shrink-0'>
						<div className='relative' ref={menuRef}>
							<button
								type='button'
								onClick={() => setMenuOpen(p => !p)}
								className='px-1.5 py-0.5 rounded-full bg-[#F2F3F5] text-neutral-700 hover:bg-neutral-200 transition-colors cursor-pointer flex items-center justify-center'
								title='Действия с компанией'
							>
								<MoreHorizontal className='w-4 h-4' />
							</button>

							{menuOpen && (
								<div className='absolute right-0 top-7 z-30 w-52 rounded-xl bg-white shadow-lg border border-neutral-200/80 py-1 text-xs text-[#222224]'>
									<button
										type='button'
										onClick={() => setMenuOpen(false)}
										className='w-full text-left px-3.5 py-2 hover:bg-neutral-100 transition-colors flex items-center gap-2 cursor-pointer'
									>
										<Edit2 className='w-3.5 h-3.5 text-neutral-500' />
										<span>Редактировать компанию</span>
									</button>
									<button
										type='button'
										onClick={() => setMenuOpen(false)}
										className='w-full text-left px-3.5 py-2 hover:bg-neutral-100 transition-colors flex items-center gap-2 cursor-pointer'
									>
										<Plus className='w-3.5 h-3.5 text-neutral-500' />
										<span>Добавить компанию</span>
									</button>
								</div>
							)}
						</div>

						{/* Стрелочка показывается ТОЛЬКО если у пользователя > 1 компании */}
						{hasMultipleCompanies && (
							<button
								type='button'
								onClick={() => setCompanyDropdownOpen(p => !p)}
								className='p-0.5 text-neutral-600 hover:text-[#222224] transition-colors cursor-pointer'
								title='Сменить активную компанию'
							>
								<ChevronDown
									className={cn(
										'w-5 h-5 transition-transform duration-200',
										companyDropdownOpen && 'rotate-180',
									)}
								/>
							</button>
						)}
					</div>
				</div>

				{/* Средняя строка: ИНН + плашка "группа компаний" (только если есть) */}
				<div className='flex flex-wrap items-center justify-between gap-2 my-2.5'>
					<span className='text-sm text-neutral-500'>
						ID {activeCompany.inn}
					</span>

					{activeCompany.companyGroup && (
						<span className='tag-neutral'>{activeCompany.companyGroup}</span>
					)}
				</div>

				{/* Нижняя строка: Дата регистрации + Город/область */}
				<div className='flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-500'>
					<span>{activeCompany.registrationDate}</span>
					<span>
						{activeCompany.city}, {activeCompany.region}
					</span>
				</div>
			</div>

			{/* Правая карточка: Пользователь ЛПР (5 колонок из 12) */}
			<div className='profile-card lg:col-span-5'>
				<div className='flex items-start justify-between gap-3'>
					<h2 className='text-xl font-semibold text-[#222224]'>
						{user.fullName}
					</h2>

					{/* Кнопки редактирования профиля и выхода */}
					<div className='flex items-center gap-1.5 shrink-0'>
						<button
							type='button'
							title='Редактировать профиль'
							className='w-6 h-6 rounded-full border border-[#D97706]/50 bg-[#FFF4E5] text-[#222224] inline-flex items-center justify-center hover:bg-[#FFE8C2] transition-colors cursor-pointer'
						>
							<Edit2 className='w-3 h-3' />
						</button>
						<button
							type='button'
							title='Выйти из аккаунта'
							onClick={logout}
							className='w-6 h-6 rounded-full border border-[#EF3124]/40 bg-[#FFE8E6] text-[#222224] inline-flex items-center justify-center hover:bg-[#FFD5D1] transition-colors cursor-pointer'
						>
							<LogOut className='w-3 h-3' />
						</button>
					</div>
				</div>

				<div className='flex flex-wrap items-center justify-between gap-2 mt-8 text-sm text-neutral-500'>
					<span>{user.roleTitle ?? user.role}</span>
					{user.city && <span>{user.city}</span>}
				</div>
			</div>
		</div>
	)
}

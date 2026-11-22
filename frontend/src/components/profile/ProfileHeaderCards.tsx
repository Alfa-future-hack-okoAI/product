import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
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
import { logoutUser } from '@/services/profileService'

interface ProfileHeaderCardsProps {
	user: UserProfile
	activeCompany: ActiveCompanyDetails
	availableCompanies: AvailableCompanyItem[]
	onSelectCompany: (companyId: string) => Promise<void> | void
	onAddCompany: () => void
	onEditCompany?: () => void
}

export const ProfileHeaderCards = ({
	user,
	activeCompany,
	availableCompanies,
	onSelectCompany,
	onAddCompany,
	onEditCompany,
}: ProfileHeaderCardsProps) => {
	const [menuOpen, setMenuOpen] = useState(false)
	const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false)

	const menuRef = useRef<HTMLDivElement>(null)
	const dropdownRef = useRef<HTMLDivElement>(null)
	const navigate = useNavigate()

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

	const handleLogout = () => {
		logoutUser()
		navigate('/login', { replace: true })
	}

	const locationLabel =
		activeCompany.city !== '---' && activeCompany.region !== '---'
			? `${activeCompany.city}, ${activeCompany.region}`
			: activeCompany.city !== '---'
				? activeCompany.city
				: activeCompany.region

	return (
		<div className='grid grid-cols-1 lg:grid-cols-12 gap-3'>
			{/* Левая карточка: Компания (7 колонок из 12) */}
			<div className='profile-card lg:col-span-7 relative'>
				<div className='flex items-start justify-between'>
					<div className='relative mt-3' ref={dropdownRef}>
						<div
							onClick={() => {
								if (hasMultipleCompanies) setCompanyDropdownOpen(p => !p)
							}}
							className={cn(
								'inline-flex items-center gap-2 select-none',
								hasMultipleCompanies && 'cursor-pointer group',
							)}
							title={
								hasMultipleCompanies ? 'Сменить активную компанию' : undefined
							}
						>
							<h1 className='text-xl font-semibold text-[#222224] group-hover:text-[#EF3124] transition-colors'>
								{activeCompany.name}
							</h1>

							{hasMultipleCompanies && (
								<ChevronDown
									className={cn(
										'w-5 h-5 text-neutral-600 group-hover:text-[#EF3124] transition-all duration-200 shrink-0 translate-y-[1px]',
										companyDropdownOpen && 'rotate-180 text-[#EF3124]',
									)}
								/>
							)}
						</div>

						{/* Выпадающий список компаний */}
						{hasMultipleCompanies && companyDropdownOpen && (
							<div className='menu-dropdown left-0 top-9 z-30 min-w-[290px]'>
								{availableCompanies.map(comp => (
									<button
										key={comp.id}
										type='button'
										onClick={() => {
											onSelectCompany(comp.id)
											setCompanyDropdownOpen(false)
										}}
										className={cn(
											'w-full text-left px-4 py-2 hover:bg-neutral-100 transition-colors flex flex-row items-center justify-between gap-4 cursor-pointer',
											comp.id === activeCompany.id &&
												'bg-[#FFF0EF]/60 text-[#EF3124]',
										)}
									>
										<span className='font-medium truncate'>{comp.name}</span>
										<span className='text-xs text-neutral-400 shrink-0'>
											{comp.isSynthetic ? 'синт. данные' : `ИНН ${comp.inn}`}
										</span>
									</button>
								))}
							</div>
						)}
					</div>

					{/* Меню ••• */}
					<div className='flex flex-col items-end shrink-0' ref={menuRef}>
						<button
							type='button'
							onClick={() => setMenuOpen(p => !p)}
							className='-mt-1 -mr-2 menu-horizontal-btn'
							title='Действия с компанией'
						>
							<MoreHorizontal className='w-6 h-6 -mt-1 -mb-1' />
						</button>
						<div className='relative'>
							{menuOpen && (
								<div className='right-0 top-2 z-30 menu-dropdown min-w-[230px]'>
									<button
										type='button'
										disabled={!onEditCompany}
										onClick={() => { setMenuOpen(false); onEditCompany?.() }}
										className='w-full text-left px-3.5 py-2 hover:bg-neutral-100 transition-colors flex items-center gap-2 cursor-pointer'
									>
										<span className='flex items-center gap-2'>
											<Edit2 className='w-3.5 h-3.5 text-neutral-400' />
											<span>Редактировать</span>
										</span>
									</button>
									<button
										type='button'
										onClick={() => {
											setMenuOpen(false)
											onAddCompany()
										}}
										className='w-full text-left px-3.5 py-2 hover:bg-neutral-100 transition-colors flex items-center gap-2 cursor-pointer'
									>
										<Plus className='w-3.5 h-3.5 text-neutral-500' />
										<span>Добавить компанию</span>
									</button>
								</div>
							)}
						</div>
					</div>
				</div>

				{/* Средняя строка: ИНН или пометка "это компания из синт. данных" + группа */}
				<div className='flex flex-wrap items-center justify-between gap-2 my-2.5'>
					<span className='text-sm text-neutral-500'>
						{activeCompany.isSynthetic
							? 'это компания из синт. данных'
							: `ИНН ${activeCompany.inn}`}
					</span>

					{activeCompany.companyGroup && (
						<span className='tag-neutral'>{activeCompany.companyGroup}</span>
					)}
				</div>

				{/* Нижняя строка: Возраст (для синтетики) или Рег (для ИНН) + Город/регион */}
				<div className='flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-500'>
					<span>
						{activeCompany.isSynthetic
							? `возраст: ${activeCompany.registrationDate}`
							: `рег: ${activeCompany.registrationDate}`}
					</span>
					<span>{locationLabel}</span>
				</div>
			</div>

			{/* Правая карточка: Пользователь ЛПР (5 колонок из 12) */}
			<div className='profile-card lg:col-span-5'>
				<div className='flex items-start justify-between mt-3 gap-3'>
					<h2 className='text-xl font-semibold text-[#222224]'>{user.name}</h2>

					<div className='flex items-center gap-1.5 shrink-0'>
						<button
							type='button'
							title='Редактирование профиля в разработке'
							disabled
							className='w-6 h-6 rounded-lg border border-[#D97706]/40 bg-[#FFF4E5]/60 text-neutral-400 inline-flex items-center justify-center cursor-not-allowed'
						>
							<Edit2 className='w-3 h-3' />
						</button>
						<button
							type='button'
							onClick={handleLogout}
							title='Выйти из аккаунта'
							className='w-6 h-6 rounded-lg border border-[#EF3124]/40 bg-[#FFE8E6] text-[#222224] inline-flex items-center justify-center hover:bg-[#FFD5D1] transition-colors cursor-pointer'
						>
							<LogOut className='w-3 h-3' />
						</button>
					</div>
				</div>

				<div className='flex flex-wrap items-center justify-between gap-2 mt-8 text-sm text-neutral-500'>
					<span>{user.role}</span>
					<span>{user.city}</span>
				</div>
			</div>
		</div>
	)
}

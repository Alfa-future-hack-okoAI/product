import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
	ALFA_COMPANY_ID,
	ALFA_DEMO_SESSION_PATH,
	ALFA_LOGIN_PATH,
	ALFA_USER_ID,
} from '@/constants/alfaIntegration'
import {
	fetchCompanyDetail,
	fetchCurrentUser,
	saveActiveCompanyState,
	saveAuthSession,
} from '@/services/profileService'
import type { AuthLoginResponse } from '@/types/profile'

const requestLocalDemoSession = async (): Promise<AuthLoginResponse | null> => {
	const response = await fetch(ALFA_DEMO_SESSION_PATH, { method: 'POST' })
	if (response.status === 404) return null
	if (!response.ok) throw new Error('Не удалось открыть локальную демосессию')
	return response.json()
}

export const AlfaEntryPage = () => {
	const navigate = useNavigate()
	const demoSession = useRef<Promise<AuthLoginResponse | null> | null>(null)
	const [error, setError] = useState('')

	useEffect(() => {
		const controller = new AbortController()
		const { signal } = controller

		const openDigest = async () => {
			if (!localStorage.getItem('access_token') && import.meta.env.DEV) {
				demoSession.current ??= requestLocalDemoSession()
				const session = await demoSession.current
				if (signal.aborted) return
				if (session && !localStorage.getItem('access_token')) saveAuthSession(session)
			}

			if (!localStorage.getItem('access_token')) {
				navigate(ALFA_LOGIN_PATH, { replace: true })
				return
			}

			const user = await fetchCurrentUser(signal)
			if (signal.aborted) return
			if (user.id !== ALFA_USER_ID) {
				setError('Чтобы открыть дайджест «Гидагени», войдите как Евгения Михайлова.')
				return
			}

			const company = await fetchCompanyDetail(ALFA_COMPANY_ID, signal)
			if (signal.aborted) return
			if (company.id !== ALFA_COMPANY_ID || company.source !== 'fixture' || !company.role) {
				setError('У этой учётной записи нет доступа к дайджесту «Гидагени».')
				return
			}

			saveActiveCompanyState(company.id, false)
			navigate('/ai', { replace: true })
		}

		void openDigest().catch(() => {
			if (!signal.aborted) setError('Не удалось открыть дайджест «Гидагени».')
		})
		return () => controller.abort()
	}, [navigate])

	return (
		<div className='flex w-full max-w-xl flex-col gap-4 rounded-3xl bg-white px-8 py-16 text-center'>
			<p role='status'>{error || 'Открываем дайджест…'}</p>
			{error && <Link to={ALFA_LOGIN_PATH} className='link-underlined'>Войти в Альфа Око</Link>}
		</div>
	)
}

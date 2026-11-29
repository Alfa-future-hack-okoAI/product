import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ALFA_DASHBOARD_PATH, ALFA_LOGIN_PATH } from '@/constants/alfaIntegration'
import { loadAlfaContext, requestLocalAlfaSession, selectAlfaCompany } from '@/services/alfaService'
import { saveAuthSession } from '@/services/profileService'
import type { AuthLoginResponse } from '@/types/profile'

export const AlfaEntryPage = () => {
	const navigate = useNavigate()
	// из сторис виджета приходит карточка (contextFeedItemId, cardId…) — чат открывает разговор о ней
	const { search } = useLocation()
	const demoSession = useRef<Promise<AuthLoginResponse | null> | null>(null)
	const [error, setError] = useState('')

	useEffect(() => {
		const controller = new AbortController()
		const { signal } = controller
		const hasSession = () => Boolean(localStorage.getItem('access_token') || localStorage.getItem('refresh_token'))

		const openDigest = async () => {
			if (!hasSession() && import.meta.env.DEV) {
				demoSession.current ??= requestLocalAlfaSession()
				const session = await demoSession.current
				if (signal.aborted) return
				if (session && !hasSession()) saveAuthSession(session)
			}

			if (!hasSession()) {
				navigate(ALFA_LOGIN_PATH, { replace: true })
				return
			}

			const { demoUser, company } = await loadAlfaContext(signal)
			if (signal.aborted) return
			if (!demoUser || !company) {
				setError('Выберите демоучётную запись с доступной компанией.')
				return
			}

			selectAlfaCompany(company)
			if (import.meta.env.VITE_ALFA_SPLIT_FRONTEND === 'true') {
				window.location.replace('/ai' + search + '#digest')
				return
			}

			// из сторис приходит карточка: чат один раз задаёт вопрос о ней (autoQuestionId, как в ленте новостей)
			navigate(`/ai${search}`, { replace: true, state: new URLSearchParams(search).has('contextFeedItemId') ? { autoQuestionId: crypto.randomUUID() } : undefined })
		}

		void openDigest().catch(() => {
			if (!signal.aborted) setError('Не удалось открыть дайджест.')
		})
		return () => controller.abort()
	}, [navigate, search])

	return (
		<div className='flex w-full max-w-xl flex-col gap-4 rounded-3xl bg-white px-8 py-16 text-center'>
			<p role='status'>{error || 'Открываем дайджест…'}</p>
			{error && <a href={ALFA_DASHBOARD_PATH} className='link-underlined'>Вернуться к выбору компании</a>}
		</div>
	)
}

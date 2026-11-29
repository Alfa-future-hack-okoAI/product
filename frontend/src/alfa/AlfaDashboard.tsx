import { useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import {
	ALFA_COMPANY_ID,
	ALFA_DASHBOARD_LOGIN_PATH,
	ALFA_DEFAULT_USER,
	ALFA_DEMO_USERS,
	ALFA_ENTRY_PATH,
	ALFA_SPLIT_DEV_USERS,
} from '@/constants/alfaIntegration'
import { loadAlfaContext, requestLocalAlfaSession, selectAlfaCompany } from '@/services/alfaService'
import { fetchCurrentUser, logoutUser, saveAuthSession } from '@/services/profileService'
import { fetchLatestSavedDigest } from '@/services/timelineService'
import { fetchNewsSummary } from '@/services/analyticsService'
import type { AiDigestResponse } from '@/types/ai'
import type { UserProfile } from '@/types/profile'
import { AlfaOkoWidget } from './AlfaOkoWidget'
import { selectDigestStories, selectStories, type AlfaStory } from './stories'

const digestExcerpt = (digest: AiDigestResponse) => {
	const text = [
		...digest.triggers.map(trigger => trigger.text),
		...digest.businessImpact,
		...digest.recommendedActions,
	].find(value => value.trim())?.replace(/\s+/g, ' ').trim()
	if (!text || text.length <= 135) return text
	const cut = text.lastIndexOf(' ', 134)
	return `${text.slice(0, cut >= 95 ? cut : 134).trimEnd()}…`
}

type AlfaContext = Awaited<ReturnType<typeof loadAlfaContext>>
type DashboardAuthState =
	| { status: 'checking' }
	| { status: 'error'; message: string }
	| { status: 'verified'; message: string }

const isUnauthorized = (error: unknown) => isAxiosError(error) && error.response?.status === 401

export const AlfaDashboard = () => {
	const [auth, setAuth] = useState<DashboardAuthState>({ status: 'checking' })
	const [context, setContext] = useState<AlfaContext | null>(null)
	const [preview, setPreview] = useState<{ companyId: string; text: string; stories: AlfaStory[] }>()
	const [switchingUser, setSwitchingUser] = useState(false)
	const [switchError, setSwitchError] = useState('')
	const company = context?.company
	const splitDevUser = ALFA_SPLIT_DEV_USERS.find(user => user.id === context?.demoUser?.id)

	useEffect(() => {
		const controller = new AbortController()
		const { signal } = controller

		const load = async () => {
			if (!localStorage.getItem('access_token') && !localStorage.getItem('refresh_token')) {
				window.location.replace(ALFA_DASHBOARD_LOGIN_PATH)
				return
			}

			let user: UserProfile | null = null
			try {
				user = await fetchCurrentUser(signal)
				if (signal.aborted) return
				setAuth({ status: 'verified', message: 'Загружаем дайджест…' })

				const next = await loadAlfaContext(signal, user)
				if (signal.aborted) return
				setContext(next)
				setAuth({ status: 'verified', message: next.demoUser ? 'У пользователя пока нет компаний.' : 'Выберите демоучётную запись.' })
			} catch (error) {
				if (signal.aborted) return
				if (isUnauthorized(error)) {
					logoutUser()
					window.location.replace(ALFA_DASHBOARD_LOGIN_PATH)
					return
				}
				if (user) {
					setAuth({ status: 'verified', message: 'Не удалось загрузить данные компании. Обновите страницу, чтобы повторить.' })
				} else {
					setAuth({ status: 'error', message: 'Не удалось проверить вход. Попробуйте ещё раз.' })
				}
			}
		}

		void load()
		return () => controller.abort()
	}, [])

	useEffect(() => {
		if (!company?.isSynthetic || switchingUser) return
		const controller = new AbortController()
		const { signal } = controller
		const companyId = company.id

		void Promise.allSettled([
			fetchNewsSummary(companyId, '7d', undefined, { waitForPreparation: false, signal }),
			fetchLatestSavedDigest(companyId, signal),
		]).then(([summaryResult, digestResult]) => {
			if (signal.aborted || switchingUser) return
			const summary = summaryResult.status === 'fulfilled' ? summaryResult.value : null
			const digest = digestResult.status === 'fulfilled' ? digestResult.value : null
			const digestStories = selectDigestStories(digest?.entry)
			const items = digestStories.length ? digestStories : summary ? selectStories(summary.highlights) : []
			const excerpt = digest ? digestExcerpt(digest) : ''
			const hasLoadError = summaryResult.status === 'rejected' || digestResult.status === 'rejected'
			let text = ''
			if (!items.length) {
				text = hasLoadError
					? 'Не удалось загрузить данные Альфа Око. Обновите страницу, чтобы повторить.'
					: excerpt || 'Аналитика для вас от Oko Ai'
			}
			setPreview({
				companyId,
				stories: items,
				text,
			})
		})
		return () => controller.abort()
	}, [company, switchingUser])

	const changeCompany = (companyId: string) => {
		const next = context?.companies.find(item => item.id === companyId)
		if (!context || !next || next.id === company?.id) return
		selectAlfaCompany(next)
		setPreview(undefined)
		setContext({ ...context, company: next })
	}

	const changeUser = async (userId: string) => {
		if (!userId || userId === context?.demoUser?.id) return
		if (!import.meta.env.DEV) {
			window.location.assign(ALFA_DASHBOARD_LOGIN_PATH)
			return
		}
		setSwitchingUser(true)
		setSwitchError('')
		try {
			const session = await requestLocalAlfaSession(userId)
			if (!session) {
				window.location.assign(ALFA_DASHBOARD_LOGIN_PATH)
				return
			}
			saveAuthSession(session)
			window.location.reload()
		} catch {
			setSwitchingUser(false)
			setSwitchError('Не удалось сменить пользователя.')
		}
	}

	if (auth.status !== 'verified') {
		return (
			<div role='status' aria-live='polite' style={{ padding: '2rem', textAlign: 'center', color: '#747882' }}>
				<p>{auth.status === 'checking' ? 'Проверяем вход…' : auth.message}</p>
				{auth.status === 'error' && <button type='button' onClick={() => window.location.reload()}>Повторить</button>}
			</div>
		)
	}
	const originalHeader = !context || (context.demoUser?.id === ALFA_DEFAULT_USER && company?.id === ALFA_COMPANY_ID)
	const selectedPreview = company && preview?.companyId === company.id ? preview : undefined
	const previewText = switchingUser ? 'Переключаем пользователя…' : switchError || (!company ? auth.message :
		!company.isSynthetic ? 'Для компании, добавленной по ИНН, аналитика пока недоступна.' : selectedPreview?.text ?? 'Загружаем главное за неделю…')
	const stories = !switchingUser && !switchError ? selectedPreview?.stories ?? [] : []
	const entryUrl = switchingUser ? undefined : ALFA_ENTRY_PATH

	return (
		<>
			<img
				className='alfa-entry__image'
				src='/alfa/dashboard.png'
				width='5504'
				height='3072'
				alt='Демонстрационный экран Альфа-Бизнеса для компании «Гидагени»'
			/>
			<AlfaOkoWidget key={company?.id ?? 'none'} stories={stories} entryUrl={entryUrl} fallback={previewText} />
			<a className='alfa-entry__link alfa-entry__link--sidebar' href={entryUrl} aria-label='Альфа Око' />
			<div className='alfa-control alfa-control--company'>
				{!originalHeader && (
					<div className='alfa-company-label'>
						<strong>{company?.name ?? 'Компания не выбрана'}</strong>
						<span>{context.user.name}</span>
					</div>
				)}
				<select aria-label='Сменить компанию' value={company?.id ?? ''}
					disabled={!context?.companies.length || switchingUser}
					onChange={event => changeCompany(event.target.value)}>
					{!company && <option value=''>Компания</option>}
					{context?.companies.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
				</select>
			</div>
			<div className='alfa-control alfa-control--user'>
				<select aria-label='Сменить пользователя' value={context?.demoUser?.id ?? ''} disabled={switchingUser}
					onChange={event => { void changeUser(event.target.value) }}>
					<option value='' disabled>Выберите пользователя</option>
					{splitDevUser && (
						<option key={splitDevUser.id} value={splitDevUser.id} disabled>
							{splitDevUser.role} · {splitDevUser.id}
						</option>
					)}
					{ALFA_DEMO_USERS.map(user => <option key={user.id} value={user.id}>{user.role} · {user.id}</option>)}
				</select>
			</div>
		</>
	)
}

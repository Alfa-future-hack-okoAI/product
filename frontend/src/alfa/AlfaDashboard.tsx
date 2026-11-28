import { useEffect, useState } from 'react'
import { ALFA_COMPANY_ID, ALFA_DASHBOARD_LOGIN_PATH, ALFA_DEFAULT_USER, ALFA_DEMO_USERS, ALFA_ENTRY_PATH } from '@/constants/alfaIntegration'
import { loadAlfaContext, requestLocalAlfaSession, selectAlfaCompany } from '@/services/alfaService'
import { saveAuthSession } from '@/services/profileService'
import { fetchLatestSavedDigest } from '@/services/timelineService'
import { fetchNewsSummary } from '@/services/analyticsService'
import type { AiDigestResponse } from '@/types/ai'
import { AlfaOkoWidget } from './AlfaOkoWidget'
import { selectStories, type AlfaStory } from './stories'

const digestExcerpt = (digest: AiDigestResponse) => {
	const text = [
		...digest.triggers.map(trigger => trigger.text),
		...digest.businessImpact,
		...digest.recommendedActions,
		digest.greeting,
	].find(value => value.trim())?.replace(/\s+/g, ' ').trim()
	if (!text || text.length <= 135) return text
	const cut = text.lastIndexOf(' ', 134)
	return `${text.slice(0, cut >= 95 ? cut : 134).trimEnd()}…`
}

type AlfaContext = Awaited<ReturnType<typeof loadAlfaContext>>

export const AlfaDashboard = () => {
	const [context, setContext] = useState<AlfaContext | null>(null)
	const [preview, setPreview] = useState<{ companyId: string; text: string; hasDigest?: boolean; stories: AlfaStory[] }>()
	const [sessionStatus, setSessionStatus] = useState('Загружаем дайджест…')
	const [switchingUser, setSwitchingUser] = useState(false)
	const [switchError, setSwitchError] = useState('')
	const company = context?.company

	useEffect(() => {
		const controller = new AbortController()
		const { signal } = controller

		const load = async () => {
			if (!localStorage.getItem('access_token') && import.meta.env.DEV) {
				const session = await requestLocalAlfaSession()
				if (signal.aborted) return
				if (session && !localStorage.getItem('access_token')) saveAuthSession(session)
			}
			if (!localStorage.getItem('access_token')) {
				setSessionStatus('Войдите, чтобы увидеть дайджест.')
				return
			}

			const next = await loadAlfaContext(signal)
			if (signal.aborted) return
			setContext(next)
			setSessionStatus(next.demoUser ? 'У пользователя пока нет компаний.' : 'Выберите демоучётную запись.')
		}

		void load().catch(() => {
			if (!signal.aborted) setSessionStatus('Не удалось загрузить профиль.')
		})
		return () => controller.abort()
	}, [])

	useEffect(() => {
		if (!company?.isSynthetic || switchingUser) return
		const controller = new AbortController()
		const { signal } = controller
		// Сторис — по карточкам сводки за неделю; пока сводки нет — фрагмент сохранённого дайджеста
		const stories = fetchNewsSummary(company.id, '7d', undefined, { waitForPreparation: false, signal })
			.then(summary => selectStories(summary.highlights))
			.catch(() => [] as AlfaStory[])
		const excerpt = fetchLatestSavedDigest(company.id, signal)
			.then(digest => (digest && digestExcerpt(digest)) || '')
			.catch(() => '')
		void Promise.all([stories, excerpt]).then(([items, text]) => {
			if (signal.aborted) return
			setPreview({
				companyId: company.id,
				stories: items,
				text: text || 'Свежих карточек для компании пока нет. Око подготовит их после утреннего анализа.',
				hasDigest: Boolean(text),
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

	const originalHeader = !context || (context.demoUser?.id === ALFA_DEFAULT_USER && company?.id === ALFA_COMPANY_ID)
	const selectedPreview = company && preview?.companyId === company.id ? preview : undefined
	const previewText = switchingUser ? 'Переключаем пользователя…' : switchError || (!company ? sessionStatus :
		!company.isSynthetic ? 'Для компании, добавленной по ИНН, аналитика пока недоступна.' : selectedPreview?.text ?? 'Загружаем главное за неделю…')
	const stories = !switchingUser && !switchError ? selectedPreview?.stories ?? [] : []
	// Без входа кнопка ведёт на вход с возвратом на главную: иначе после входа человек попал бы сразу в чат, мимо сторис
	const signedOut = !localStorage.getItem('access_token')
	const entryUrl = switchingUser ? undefined : signedOut ? ALFA_DASHBOARD_LOGIN_PATH : ALFA_ENTRY_PATH

	return (
		<>
			<AlfaOkoWidget key={company?.id ?? 'none'} stories={stories} entryUrl={entryUrl} fallback={previewText} signedOut={signedOut} />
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
					{ALFA_DEMO_USERS.map(user => <option key={user.id} value={user.id}>{user.role} · {user.id}</option>)}
				</select>
			</div>
		</>
	)
}

import { isAxiosError } from 'axios'
import type { TimePeriod } from '@/types/news'
import { ACCOUNT_API, BI_API, apiClient } from './apiClient'
import { loadSession } from './session'

interface Preparation {
	request_id: string
	status: 'pending' | 'queued' | 'ready' | 'failed'
	error?: { message: string }
}

interface SavedPreparation {
	key: string
	requestId?: string
}

const running = new Map<string, Promise<string>>()
const presentationRefreshes = new Map<string, Promise<boolean>>()
const presentationUpdatedAt = new Map<string, number>()
const PRESENTATION_REFRESH_INTERVAL_MS = 30_000

const storageKey = (companyId: string, period?: TimePeriod) =>
	`oko:preparation:${loadSession()?.user.id}:${companyId}:${period ?? 'auto'}`

const loadPreparation = (key: string): SavedPreparation | null => {
	try {
		return JSON.parse(sessionStorage.getItem(key) ?? 'null') as SavedPreparation | null
	} catch {
		return null
	}
}

export const requestAiPreparation = (companyId: string, period?: TimePeriod) => {
	const key = storageKey(companyId, period)
	const active = running.get(key)
	if (active) return active
	const presentationKey = storageKey(companyId)
	const promise = runPreparation(companyId, period, key).then(requestId => {
		presentationUpdatedAt.set(presentationKey, Date.now())
		return requestId
	}).finally(() => running.delete(key))
	running.set(key, promise)
	return promise
}

async function runPreparation(companyId: string, period: TimePeriod | undefined, key: string) {
	const saved = loadPreparation(key) ?? { key: crypto.randomUUID() }
	const path = `${ACCOUNT_API}/companies/${companyId}/ai-preparations`
	sessionStorage.setItem(key, JSON.stringify(saved))
	const deadline = Date.now() + 5 * 60_000
	if (!saved.requestId) {
		try {
			const { data } = await apiClient.post<Preparation>(path, period ? { period } : {}, {
				headers: { 'Idempotency-Key': saved.key },
			})
			saved.requestId = data.request_id
			sessionStorage.setItem(key, JSON.stringify(saved))
		} catch (error) {
			if (isAxiosError(error) && error.response && [403, 404, 409, 422].includes(error.response.status)) {
				sessionStorage.removeItem(key)
			}
			throw error
		}
	}

	let ready = false
	while (Date.now() < deadline) {
		if (!ready) {
			const { data } = await apiClient.get<Preparation>(`${path}/${saved.requestId}`)
			if (data.status === 'failed') {
				sessionStorage.removeItem(key)
				throw new Error(data.error?.message ?? 'Не удалось подготовить аналитику.')
			}
			ready = data.status === 'ready'
		}
		if (ready) {
			const { data } = await apiClient.get<{ state: string }>(
				`${BI_API}/analyses/${saved.requestId}/sync`,
				{ validateStatus: status => status === 200 || status === 404 },
			)
			if (data.state === 'synced') {
				sessionStorage.removeItem(key)
				return saved.requestId!
			}
			if (data.state === 'blocked') {
				sessionStorage.removeItem(key)
				throw new Error('Анализ готов, но Business Impact не смог его импортировать.')
			}
		}
		await new Promise(resolve => setTimeout(resolve, 1500))
	}
	throw new Error('Аналитика ещё готовится. Обновите страницу позже.')
}

export const waitForPreparation = async (companyId: string) => {
	const key = storageKey(companyId)
	const active = running.get(key)
	if (active) return active
	if (loadPreparation(key)) return requestAiPreparation(companyId)
}

export const readPreparedView = async <T extends { analysis: unknown }>(
	companyId: string,
	read: () => Promise<T>,
): Promise<T> => {
	const saved = await read()
	if (saved.analysis) return saved
	const prepared = await waitForPreparation(companyId).catch(() => undefined)
	return prepared ? read() : saved
}

export const prepareUpdatedCompany = async (companyId: string) => {
	await waitForPreparation(companyId).catch(() => undefined)
	const key = storageKey(companyId)
	sessionStorage.removeItem(key)
	await requestAiPreparation(companyId)
}

export const refreshPresentation = async (companyId: string) => {
	const key = storageKey(companyId)
	const response = await apiClient.post(`${BI_API}/companies/${companyId}/presentation/refresh`, undefined, {
		validateStatus: status => status === 204 || status === 404,
	})
	if (response.status !== 204) return false
	presentationUpdatedAt.set(key, Date.now())
	return true
}

export const revalidatePresentation = (companyId: string, force = false): Promise<boolean> => {
	if (import.meta.env.VITE_USE_MOCKS === '1') return Promise.resolve(false)
	const key = storageKey(companyId)
	const active = presentationRefreshes.get(key)
	if (active) return active
	if (!force && Date.now() - (presentationUpdatedAt.get(key) ?? 0) < PRESENTATION_REFRESH_INTERVAL_MS) {
		return Promise.resolve(false)
	}
	const refresh = waitForPreparation(companyId).catch(() => undefined).then(prepared =>
		prepared ? true : refreshPresentation(companyId),
	).finally(() => presentationRefreshes.delete(key))
	presentationRefreshes.set(key, refresh)
	return refresh
}

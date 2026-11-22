import axios from 'axios'
import { apiClient, impactClient } from './apiClient'
import { createPreparationCoordinator } from './preparationFlow'
import type { Preparation, PreparationOptions } from './preparationFlow'

import type { TimePeriod } from '@/types/news'

const prepare = createPreparationCoordinator({
	api: {
		async available(companyId) {
			const { data } = await apiClient.get(`/companies/${companyId}`)
			return data.source !== 'checko' && data.ai_preparation_available !== false
		},
		async hasAnalysis(companyId) {
			const { data } = await impactClient.get('/summary', { params: { company_id: companyId, period: '7d', collapse: true } })
			return data.analysis?.status === 'ready' || data.analysis?.status === 'partial'
		},
		async start(companyId, key, period) {
			const { data } = await apiClient.post<Preparation>(`/companies/${companyId}/ai-preparations`,
				period ? { period } : {}, { headers: { 'Idempotency-Key': key } })
			return data
		},
		async status(companyId, requestId) {
			const { data } = await apiClient.get<Preparation>(`/companies/${companyId}/ai-preparations/${requestId}`)
			return data
		},
		async sync(requestId) {
			try { return (await impactClient.get(`/analyses/${requestId}/sync`)).data }
			catch (error) {
				if (axios.isAxiosError(error) && error.response?.status === 404) return { state: 'waiting' }
				throw error
			}
		},
	},
	storage: window.localStorage,
	uuid: () => crypto.randomUUID(),
	sleep: () => new Promise(resolve => setTimeout(resolve, 1500)),
	now: () => Date.now(),
})

export async function ensureCompanyAnalysis(companyId: string, options?: PreparationOptions) {
	const id = localStorage.getItem('user_id') ?? (await apiClient.get<{ id: string }>('/users/me')).data.id
	localStorage.setItem('user_id', id)
	return prepare(id, companyId, options)
}

export const triggerPeriodReport = (companyId: string, period: TimePeriod) =>
	ensureCompanyAnalysis(companyId, { period })

export async function readPreparedView<T extends { analysis: unknown }>(
	companyId: string, read: () => Promise<T>,
): Promise<T> {
	const saved = await read()
	if (saved.analysis) return saved
	const prepared = await ensureCompanyAnalysis(companyId, { resumeOnly: true }).catch(() => undefined)
	return prepared ? read() : saved
}

export async function refreshPresentation(companyId: string): Promise<boolean> {
	const response = await impactClient.post(`/companies/${companyId}/presentation/refresh`, undefined, {
		validateStatus: status => status === 204 || status === 404,
	})
	return response.status === 204
}

const refreshes = new Map<string, Promise<boolean>>()
const refreshedAt = new Map<string, number>()

export function revalidatePresentation(companyId: string, force = false): Promise<boolean> {
	const key = `${localStorage.getItem('user_id')}:${companyId}`
	const active = refreshes.get(key)
	if (active) return active
	if (!force && Date.now() - (refreshedAt.get(key) ?? 0) < 30_000) return Promise.resolve(false)
	const promise = ensureCompanyAnalysis(companyId, { resumeOnly: true }).catch(() => undefined)
		.then(prepared => prepared ? true : refreshPresentation(companyId))
		.then(updated => {
			if (updated) refreshedAt.set(key, Date.now())
			return updated
		}).finally(() => refreshes.delete(key))
	refreshes.set(key, promise)
	return promise
}

export function analysisErrorMessage(error: unknown): string {
	if (axios.isAxiosError(error)) {
		const detail = error.response?.data?.detail
		if (typeof detail === 'string') return detail
		return 'Не удалось связаться с сервисом аналитики. Повторите попытку.'
	}
	return error instanceof Error ? error.message : 'Не удалось загрузить аналитику.'
}

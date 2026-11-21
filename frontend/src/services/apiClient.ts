import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { clearSession, loadSession, saveSession } from './session'

// Both Vite and Nginx send same-origin API requests to Go API Gateway.
export const ACCOUNT_API = '/api/account-service'
export const BI_API = '/api/business-impact-service/v1'
export const INSIGHT_API = '/api/insight-service/v1'

export const apiClient = axios.create({ timeout: 120_000 })

apiClient.interceptors.request.use(config => {
	const s = loadSession()
	if (s) config.headers.Authorization = `Bearer ${s.accessToken}`
	return config
})

// access token Account-Service живёт 5 минут: при 401 один раз обновляем его
// по refresh token и повторяем запрос; не вышло — на страницу входа.
let refreshing: Promise<string | null> | null = null

const refreshToken = async (): Promise<string | null> => {
	const s = loadSession()
	if (!s) return null
	try {
		const { data } = await axios.post(`${ACCOUNT_API}/auth/refresh`, {
			refresh_token: s.refreshToken,
		})
		const current = loadSession()
		if (!current || current.refreshToken !== s.refreshToken) return current?.accessToken ?? null
		saveSession({
			...current,
			accessToken: data.access_token,
			refreshToken: data.refresh_token,
		})
		return data.access_token as string
	} catch {
		return null
	}
}

apiClient.interceptors.response.use(undefined, async (error: AxiosError) => {
	const config = error.config as
		| (InternalAxiosRequestConfig & { _retried?: boolean })
		| undefined
	if (error.response?.status !== 401 || !config || config._retried) {
		throw error
	}
	config._retried = true
	refreshing ??= refreshToken().finally(() => {
		refreshing = null
	})
	const token = await refreshing
	if (!token) {
		clearSession()
		window.location.assign('/login')
		throw error
	}
	config.headers.Authorization = `Bearer ${token}`
	return apiClient(config)
})

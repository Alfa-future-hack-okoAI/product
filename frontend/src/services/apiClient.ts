import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { clearSession, loadSession, saveSession } from './session'

// Все запросы идут на тот же адрес, что и фронтенд: в разработке их проксирует
// vite (vite.config.ts), в контейнере — nginx (nginx.conf).
//   /api/account-service/* → Account-Service (вход, профиль, компании)
//   /api/news/*, /api/ai/*  → ML-сервис (лента, сводка, чат)
export const ACCOUNT_API = '/api/account-service'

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
		saveSession({
			...s,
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

import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios'
import { ALFA_DASHBOARD_LOGIN_PATH, ALFA_DASHBOARD_PATH, ALFA_ENTRY_PATH, ALFA_LOGIN_PATH } from '@/constants/alfaIntegration'

export const apiClient = axios.create({
	baseURL: '/api/account-service',
	headers: {
		'Content-Type': 'application/json',
	},
})

// Флаги для предотвращения параллельных повторных запросов рефреша
let isRefreshing = false
let failedQueue: Array<{
	resolve: (token: string) => void
	reject: (error: unknown) => void
}> = []

const processQueue = (result: { error: unknown } | { token: string }) => {
	failedQueue.forEach(promise => {
		if ('error' in result) {
			promise.reject(result.error)
		} else {
			promise.resolve(result.token)
		}
	})
	failedQueue = []
}

// Сессия кончилась и обновить её нельзя — на страницу входа. Экран входа говорит, что случилось,
// и после входа возвращает на ту же страницу: раньше пользователь молча оказывался на входе и терял, где был.
export const SESSION_EXPIRED_KEY = 'session_expired_return_to'
const logout = () => {
	if (window.location.pathname !== '/login') {
		sessionStorage.setItem(SESSION_EXPIRED_KEY, window.location.pathname + window.location.search)
	}
	localStorage.removeItem('access_token')
	localStorage.removeItem('refresh_token')
	localStorage.removeItem('user_id')
	localStorage.removeItem('user_role')
	const path = window.location.pathname
	window.location.href = path === ALFA_DASHBOARD_PATH ? ALFA_DASHBOARD_LOGIN_PATH :
		path === ALFA_ENTRY_PATH ? ALFA_LOGIN_PATH : '/login'
}

// 1. Автоматически подставляем access_token в заголовок Authorization
const authorize: Parameters<typeof apiClient.interceptors.request.use>[0] = config => {
	const token = localStorage.getItem('access_token')
	if (token && config.headers) {
		config.headers.Authorization = `Bearer ${token}`
	}
	return config
}

apiClient.interceptors.request.use(authorize)

// 2. Обрабатываем протухание токена (401) и вызываем POST /auth/refresh.
// Ставится на каждый клиент с JWT (Account и BI): иначе на 401 от BI лента молча оставалась пустой,
// а пользователя не выкидывало на вход. Повтор запроса идёт тем же клиентом, которым его отправили.
export const withAuthRefresh = (client: AxiosInstance): AxiosInstance => {
	client.interceptors.response.use(
		response => response,
		async error => {
			const originalRequest = error.config as AxiosRequestConfig & {
				_retry?: boolean
			}

			// Если ошибка не 401 или это сам запрос логина/рефреша — отдаем ошибку сразу
			if (
				!error.response ||
				error.response.status !== 401 ||
				originalRequest.url?.includes('/auth/login') ||
				originalRequest.url?.includes('/auth/refresh')
			) {
				return Promise.reject(error)
			}

			if (originalRequest._retry) {
				return Promise.reject(error)
			}

			originalRequest._retry = true
			if (isRefreshing) {
				// Если рефреш уже летит, ставим параллельные упавшие запросы в очередь
				return new Promise<string>((resolve, reject) => {
					failedQueue.push({ resolve, reject })
				})
					.then(token => {
						if (originalRequest.headers) {
							originalRequest.headers.Authorization = `Bearer ${token}`
						}
						return client(originalRequest)
					})
					.catch(err => Promise.reject(err))
			}

			isRefreshing = true

			const refreshToken = localStorage.getItem('refresh_token')

			if (!refreshToken) {
				isRefreshing = false
				logout()
				return Promise.reject(error)
			}

			try {
				// Вызываем ручку обновления токенов бэкенда
				const { data } = await axios.post('/api/account-service/auth/refresh', {
					refresh_token: refreshToken,
				})

				const newAccessToken = data.access_token
				const newRefreshToken = data.refresh_token || refreshToken

				// Сразу перезаписываем свежие токены в LocalStorage
				localStorage.setItem('access_token', newAccessToken)
				localStorage.setItem('refresh_token', newRefreshToken)

				if (originalRequest.headers) {
					originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
				}

				processQueue({ token: newAccessToken })

				return client(originalRequest)
			} catch (refreshErr) {
				processQueue({ error: refreshErr })
				logout()
				return Promise.reject(refreshErr)
			} finally {
				isRefreshing = false
			}
		},
	)
	return client
}

withAuthRefresh(apiClient)

export const impactClient = withAuthRefresh(axios.create({ baseURL: '/api/business-impact-service/v1' }))
export const insightClient = withAuthRefresh(axios.create({ baseURL: '/api/insight-service/v1' }))
impactClient.interceptors.request.use(authorize)
insightClient.interceptors.request.use(authorize)

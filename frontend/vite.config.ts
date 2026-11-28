import path from 'path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { ALFA_DEMO_SESSION_PATH, ALFA_USER_ID } from './src/constants/alfaIntegration.ts'
import type { AuthLoginResponse } from './src/types/profile.ts'

const gatewayUrl = process.env.PRODUCT_GATEWAY_URL ?? 'http://localhost:18088'

const localAlfaSession = (): Plugin => ({
	name: 'local-alfa-session',
	apply: 'serve',
	configureServer(server) {
		const phoneNumber = process.env.ALFA_DEMO_PHONE
		const password = process.env.ALFA_DEMO_PASSWORD
		if (server.config.server.host !== '127.0.0.1' || !phoneNumber || !password) return

		server.middlewares.use((request, response, next) => {
			if (request.url !== ALFA_DEMO_SESSION_PATH) return next()

			response.setHeader('Cache-Control', 'no-store')
			response.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
			const host = `127.0.0.1:${request.socket.localPort}`
			if (request.method !== 'POST' || request.socket.remoteAddress !== '127.0.0.1' ||
				request.headers.host !== host || request.headers.origin !== `http://${host}` ||
				request.headers['sec-fetch-site'] !== 'same-origin') {
				response.statusCode = 403
				response.end()
				return
			}

			const issueSession = async () => {
				const signal = AbortSignal.timeout(15_000)
				const login = await fetch(new URL('/api/account-service/auth/login', gatewayUrl), {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ phone_number: phoneNumber, password }),
					redirect: 'error',
					signal,
				})
				if (!login.ok) throw new Error()
				const session = await login.json() as Partial<AuthLoginResponse> | null
				if (!session || typeof session.access_token !== 'string') throw new Error()

				const profile = await fetch(new URL('/api/account-service/users/me', gatewayUrl), {
					headers: { Authorization: `Bearer ${session.access_token}` },
					redirect: 'error',
					signal,
				})
				const user = profile.ok ? await profile.json() as { id?: string } | null : null
				if (user?.id !== ALFA_USER_ID) throw new Error()

				response.setHeader('Content-Type', 'application/json')
				response.end(JSON.stringify(session))
			}

			void issueSession().catch(() => {
				response.statusCode = 502
				response.end()
			})
		})
	},
})

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [react(), localAlfaSession()],
	resolve: {
		alias: {
			'@': path.resolve(import.meta.dirname, './src'),
		},
	},
	server: {
		port: 5173,
		proxy: {
			'/api': {
				target: gatewayUrl,
				changeOrigin: true,
			},
		},
	},
})

import path from 'path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { ALFA_DEMO_SESSION_PATH, ALFA_DEMO_USERS } from './src/constants/alfaIntegration.ts'
import type { AuthLoginResponse } from './src/types/profile.ts'

const gatewayUrl = process.env.PRODUCT_GATEWAY_URL ?? 'http://localhost:18088'

const localAlfaSession = (): Plugin => ({
	name: 'local-alfa-session',
	apply: 'serve',
	configureServer(server) {
		const configuredAccounts = process.env.ALFA_DEMO_ACCOUNTS_JSON
		if (server.config.server.host !== '127.0.0.1' || !configuredAccounts) return
		let accounts: Record<string, { phone_number?: string; password?: string } | undefined>
		try {
			accounts = JSON.parse(configuredAccounts)
		} catch {
			throw new Error('ALFA_DEMO_ACCOUNTS_JSON must contain valid JSON')
		}

		server.middlewares.use((request, response, next) => {
			const prefix = `${ALFA_DEMO_SESSION_PATH}/`
			if (!request.url?.startsWith(prefix)) return next()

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
			const userId = request.url.slice(prefix.length)
			const credentials = ALFA_DEMO_USERS.some(account => account.id === userId) ? accounts?.[userId] : undefined
			if (typeof credentials?.phone_number !== 'string' || typeof credentials.password !== 'string') {
				response.statusCode = 404
				response.end()
				return
			}

			const issueSession = async () => {
				const signal = AbortSignal.timeout(15_000)
				const login = await fetch(new URL('/api/account-service/auth/login', gatewayUrl), {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ phone_number: credentials.phone_number, password: credentials.password }),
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
				const user = profile.ok ? await profile.json() as { external_id?: string } | null : null
				if (user?.external_id !== userId) throw new Error()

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
	build: {
		rolldownOptions: {
			input: [
				path.resolve(import.meta.dirname, 'index.html'),
				path.resolve(import.meta.dirname, 'alfa/index.html'),
			],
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

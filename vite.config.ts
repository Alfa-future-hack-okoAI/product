import path from 'path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '')
	// Куда dev-сервер пересылает запросы API (в контейнере то же делает nginx.conf)
	const accountUrl = env.ACCOUNT_API_URL ?? 'http://localhost:18400'
	const mlUrl = env.ML_API_URL ?? 'http://localhost:8090'
	return {
		plugins: [react()],
		resolve: {
			alias: {
				'@': path.resolve(__dirname, './src'),
			},
		},
		server: {
			proxy: {
				'/api/account-service': { target: accountUrl, changeOrigin: true },
				'/api/news': { target: mlUrl, changeOrigin: true },
				'/api/ai': { target: mlUrl, changeOrigin: true },
			},
		},
	}
})

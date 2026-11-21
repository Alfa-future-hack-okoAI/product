import path from 'path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '')
	// Куда dev-сервер пересылает запросы API (в контейнере то же делает nginx.conf)
	const gatewayUrl = env.GATEWAY_API_URL ?? 'http://localhost:8088'
	return {
		plugins: [react()],
		resolve: {
			alias: {
				'@': path.resolve(__dirname, './src'),
			},
		},
		server: {
			proxy: {
				'/api': { target: gatewayUrl, changeOrigin: true },
			},
		},
	}
})

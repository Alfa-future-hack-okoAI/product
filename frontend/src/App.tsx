import { lazy, Suspense } from 'react'
import {
	BrowserRouter,
	Routes,
	Route,
	Navigate,
	Outlet,
} from 'react-router-dom'
import { loadSession } from '@/services/session'
import { AuthLayout } from '@/layouts/AuthLayout'
import { MainLayout } from '@/layouts/MainLayout'

import { LoginPage } from '@/pages/LoginPage'

// Рабочие страницы грузятся по требованию: страница входа открывается быстрее,
// а сборка не упирается в предупреждение vite о чанке больше 500 КБ
const AiChatPage = lazy(() =>
	import('@/pages/AiChatPage').then(m => ({ default: m.AiChatPage })),
)
const AnalyticsSummaryPage = lazy(() =>
	import('@/pages/AnalyticsPage').then(m => ({
		default: m.AnalyticsSummaryPage,
	})),
)
const ProfilePage = lazy(() =>
	import('@/pages/ProfilePage').then(m => ({ default: m.ProfilePage })),
)
const NewsFeedPage = lazy(() =>
	import('@/pages/NewsFeedPage').then(m => ({ default: m.NewsFeedPage })),
)

// Рабочие страницы — только после входа
const RequireSession = () =>
	loadSession() ? <Outlet /> : <Navigate to='/login' replace />

export default function App() {
	return (
		<BrowserRouter>
			<Suspense fallback={null}>
				<Routes>
					{/* Контур авторизации */}
					<Route element={<AuthLayout />}>
						<Route path='/login' element={<LoginPage />} />
					</Route>

					{/* Основной рабочий контур */}
					<Route element={<RequireSession />}>
						<Route element={<MainLayout />}>
							<Route path='/ai' element={<AiChatPage />} />
							<Route path='/analytics' element={<AnalyticsSummaryPage />} />
							<Route path='/feed' element={<NewsFeedPage />} />
							<Route path='/profile' element={<ProfilePage />} />
						</Route>
					</Route>

					{/* Дефолтный редирект */}
					<Route
						path='*'
						element={
							<Navigate to={loadSession() ? '/feed' : '/login'} replace />
						}
					/>
				</Routes>
			</Suspense>
		</BrowserRouter>
	)
}

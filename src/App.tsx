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
import { AiChatPage } from '@/pages/AiChatPage'
import { AnalyticsSummaryPage } from '@/pages/AnalyticsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { NewsFeedPage } from './pages/NewsFeedPage'

// Рабочие страницы — только после входа
const RequireSession = () =>
	loadSession() ? <Outlet /> : <Navigate to='/login' replace />

export default function App() {
	return (
		<BrowserRouter>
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
					element={<Navigate to={loadSession() ? '/feed' : '/login'} replace />}
				/>
			</Routes>
		</BrowserRouter>
	)
}

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthLayout } from '@/layouts/AuthLayout'
import { MainLayout } from '@/layouts/MainLayout'

import { LoginPage } from '@/pages/LoginPage'
import { AiChatPage } from '@/pages/AiChatPage'
import { AnalyticsSummaryPage } from '@/pages/AnalyticsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { NewsFeedPage } from './pages/NewsFeedPage'

export default function App() {
	return (
		<BrowserRouter>
			<Routes>
				{/* Контур авторизации */}
				<Route element={<AuthLayout />}>
					<Route path='/login' element={<LoginPage />} />
				</Route>

				{/* Основной рабочий контур */}
				<Route element={<MainLayout />}>
					<Route path='/ai' element={<AiChatPage />} />
					<Route path='/analytics' element={<AnalyticsSummaryPage />} />
					<Route path='/feed' element={<NewsFeedPage/>}/>
					<Route path='/profile' element={<ProfilePage />} />
				</Route>

				{/* Дефолтный редирект */}
				<Route path='*' element={<Navigate to='/login' replace />} />
			</Routes>
		</BrowserRouter>
	)
}

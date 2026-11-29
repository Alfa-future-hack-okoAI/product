import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthLayout } from '@/layouts/AuthLayout'
import { MainLayout } from '@/layouts/MainLayout'

import { ProtectedRoute } from './components/router/ProtectedRoute'

import { LoginPage } from '@/pages/LoginPage'
import { AlfaEntryPage } from '@/pages/AlfaEntryPage'
import { ALFA_ENTRY_PATH } from '@/constants/alfaIntegration'
import { AiChatPage } from '@/pages/AiChatPage'
import { AnalyticsSummaryPage } from '@/pages/AnalyticsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { ContactsSection } from '@/components/profile/ContactsSection'
import { NewsFeedPage } from './pages/NewsFeedPage'
import { AddCompanyPage } from './pages/AddCompanyPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { Toaster } from '@/components/ui/sonner'
import { ErrLayout } from './layouts/ErrLayout'

const isAlfaSplitDev = import.meta.env.VITE_ALFA_SPLIT_FRONTEND === 'true'

export default function App() {
	return (
		<BrowserRouter>
			<Toaster position='bottom-right' theme='light' richColors />
			<Routes>
				{/* Редирект с корня на основной рабочий раздел (например, профиль) */}
				<Route path='/' element={<Navigate to='/profile' replace />} />

				{/* Контур авторизации */}
				<Route element={<AuthLayout />}>
					<Route path='/login' element={<LoginPage />} />
					<Route path={ALFA_ENTRY_PATH} element={<AlfaEntryPage />} />
				</Route>

				{/* Основной рабочий контур */}
				<Route element={<ProtectedRoute />}>
					{isAlfaSplitDev && (
						<Route path='/alfa/product-profile' element={
							<div className='min-h-screen bg-[#F2F3F5] px-2 py-6'>
								<main className='mx-auto max-w-5xl space-y-4'>
									<a href='/profile' className='text-sm text-[#900013] hover:underline'>← Вернуться в DEV-профиль</a>
									<ContactsSection />
								</main>
							</div>
						} />
					)}
					<Route element={<MainLayout />}>
						<Route path='/ai' element={<AiChatPage />} />
						<Route path='/analytics' element={<AnalyticsSummaryPage />} />
						<Route path='/feed' element={<NewsFeedPage />} />
						<Route path='/profile' element={<ProfilePage />} />
						<Route path='/profile/add' element={<AddCompanyPage />} />
					</Route>
				</Route>

				{/* Любой неизвестный адрес -> страница 404 */}
				<Route element={<ErrLayout />}>
					<Route path='*' element={<NotFoundPage />} />
				</Route>
			</Routes>
		</BrowserRouter>
	)
}

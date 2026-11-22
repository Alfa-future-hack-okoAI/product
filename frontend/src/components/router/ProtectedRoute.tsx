import { Navigate, Outlet } from 'react-router-dom'

export const ProtectedRoute = () => {
	const token = localStorage.getItem('access_token')

	// Если токена нет — отправляем на страницу логина
	// replace предотвращает возврат назад по кнопке "Назад" в браузере
	if (!token) {
		return <Navigate to='/login' replace />
	}

	// Если токен есть — рендерим защищённые дочерние страницы
	return <Outlet />
}

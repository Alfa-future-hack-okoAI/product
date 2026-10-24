import axios from 'axios'
import { ACCOUNT_API, apiClient } from './apiClient'
import { clearSession, saveSession, type Session } from './session'

// Вход по телефону и паролю через Account-Service (Keycloak за ним).
// Подготовленные пароли демо-пользователей — в Account-Service,
// fixtures/generated/users_credentials.csv (создаётся при первом запуске).

interface AccountUser {
	id: string
	external_id: string
	phone_number: string
	role: string
	last_name: string
	first_name: string
	locations?: { city: string; region: string }[]
}

interface AccountCompanyBrief {
	id: string
	external_id: string
	name: string
	role: string
	// missing — профиля компании нет в данных организаторов: ни отрасли, ни выручки
	profile_status: 'available' | 'missing' | 'conflicting'
}

export const login = async (
	phone: string,
	password: string,
): Promise<Session> => {
	const { data: tokens } = await axios.post(`${ACCOUNT_API}/auth/login`, {
		phone_number: phone.trim(),
		password,
	})
	const auth = { Authorization: `Bearer ${tokens.access_token}` }
	const [{ data: user }, { data: companies }] = await Promise.all([
		axios.get<AccountUser>(`${ACCOUNT_API}/users/me`, { headers: auth }),
		axios.get<{ items: AccountCompanyBrief[] }>(`${ACCOUNT_API}/companies`, {
			headers: auth,
			params: { page_size: 100 },
		}),
	])
	const session: Session = {
		accessToken: tokens.access_token,
		refreshToken: tokens.refresh_token,
		user: {
			id: user.id,
			externalId: user.external_id,
			fullName: `${user.last_name} ${user.first_name}`,
			phone: user.phone_number,
			role: user.role,
			city: user.locations?.[0]?.city,
		},
		companies: companies.items.map(c => ({
			id: c.id,
			externalId: c.external_id,
			name: c.name,
			role: c.role,
		})),
		// по умолчанию — первая компания с профилем: по компании без профиля
		// анализировать нечего, а пользователь видел бы пустой экран
		activeCompanyId:
			(
				companies.items.find(c => c.profile_status === 'available') ??
				companies.items[0]
			)?.id ?? '',
	}
	saveSession(session)
	if (session.activeCompanyId)
		void requestAiPreparation(session.activeCompanyId)
	return session
}

export const logout = () => {
	clearSession()
	window.location.assign('/login')
}

// Сообщить ML-сервису (через Account-Service и RabbitMQ), что пользователь
// выбрал компанию: ML заранее строит карточки под его роль. Ответ не ждём —
// лента и сводка работают и без этого, просто карточки появятся позже.
export const requestAiPreparation = async (companyId: string) => {
	try {
		await apiClient.post(
			`${ACCOUNT_API}/companies/${companyId}/ai-preparations`,
			null,
			{
				headers: { 'Idempotency-Key': crypto.randomUUID() },
			},
		)
	} catch {
		// подготовка — ускорение, а не условие работы
	}
}

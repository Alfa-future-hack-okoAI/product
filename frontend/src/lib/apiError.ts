import axios from 'axios'

// Понятное сообщение об ошибке запроса к ML-сервису вместо общего «недоступен».
// 404 у ML значит: о компании ещё нет данных. Их присылает Account-Service после
// выбора компании (POST /ai-preparations), обычно через несколько секунд.
export const apiErrorText = (e: unknown, what: string): string => {
	if (axios.isAxiosError(e)) {
		const status = e.response?.status
		if (status === 404)
			return `Данные о компании ещё готовятся — обновите ${what} через несколько секунд.`
		if (status === 503)
			return `Модель сейчас недоступна; готовые карточки показываются, новые не строятся.`
		if (!e.response) return `Не удалось загрузить ${what}: сервис недоступен.`
	}
	return `Не удалось загрузить ${what}.`
}

// Компанию только что выбрали: Account отправил заявку на подготовку, и пока
// ML не получил контекст, он отвечает 404. Подождать несколько секунд и
// повторить, прежде чем показывать ошибку.
export const retryWhileNotReady = async <T>(
	load: () => Promise<T>,
	tries = 4,
	delayMs = 3000,
): Promise<T> => {
	for (let i = 1; ; i++) {
		try {
			return await load()
		} catch (e) {
			if (i >= tries || !axios.isAxiosError(e) || e.response?.status !== 404)
				throw e
			await new Promise(r => setTimeout(r, delayMs))
		}
	}
}

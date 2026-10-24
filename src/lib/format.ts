// ML-сервис отдаёт время в ISO 8601 (UTC); на экране — московское время
// в формате макета: «23.10.26 в 15:36».
const DATE = new Intl.DateTimeFormat('ru-RU', {
	timeZone: 'Europe/Moscow',
	day: '2-digit',
	month: '2-digit',
	year: '2-digit',
})
const TIME = new Intl.DateTimeFormat('ru-RU', {
	timeZone: 'Europe/Moscow',
	hour: '2-digit',
	minute: '2-digit',
})

export const formatDateTime = (iso: string | null | undefined): string => {
	if (!iso) return ''
	const d = new Date(iso)
	if (Number.isNaN(d.getTime())) return iso // уже отформатировано (заглушки)
	return `${DATE.format(d)} в ${TIME.format(d)}`
}

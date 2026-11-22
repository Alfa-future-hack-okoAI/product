export interface Preparation {
	request_id: string
	status: 'pending' | 'queued' | 'ready' | 'failed'
	error?: { message?: string } | null
}

interface SavedPreparation { key: string; requestId?: string }
export interface PreparationTransport {
	available(companyId: string): Promise<boolean>
	hasAnalysis(companyId: string): Promise<boolean>
	start(companyId: string, key: string, period?: PreparationOptions['period']): Promise<Preparation>
	status(companyId: string, requestId: string): Promise<Preparation>
	sync(requestId: string): Promise<{ state: string }>
}
export interface PreparationOptions {
	force?: boolean
	resumeOnly?: boolean
	period?: '24h' | '3d' | '7d'
	onProgress?: (message: string) => void
}

// One task per user/company survives page navigation and a browser reload.
// Persist the key before POST: a lost HTTP response must not create another job.
export function createPreparationCoordinator(deps: {
	api: PreparationTransport
	storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
	uuid: () => string
	sleep: () => Promise<void>
	now: () => number
	timeoutMs?: number
}) {
	const running = new Map<string, { promise: Promise<string | undefined>; listeners: Set<(text: string) => void> }>()
	return function prepare(scope: string, companyId: string, options: PreparationOptions = {}): Promise<string | undefined> {
		const storageKey = `analysis-preparation:${scope}:${companyId}${options.period ? `:${options.period}` : ''}`
		const active = running.get(storageKey)
		if (active) {
			if (options.onProgress) active.listeners.add(options.onProgress)
			options.onProgress?.('Анализируем новости компании… Это может занять несколько минут.')
			return active.promise
		}
		const listeners = new Set<(text: string) => void>()
		if (options.onProgress) listeners.add(options.onProgress)
		const progress = (text: string) => listeners.forEach(fn => fn(text))
		const promise = (async () => {
			let saved: SavedPreparation | null = null
			try { saved = JSON.parse(deps.storage.getItem(storageKey) || 'null') as SavedPreparation | null } catch { /* ignore damaged browser state */ }
			if (!saved && options.resumeOnly) return
			if (!companyId || !await deps.api.available(companyId)) {
				throw new Error('Для компаний, добавленных по ИНН, аналитика пока недоступна.')
			}
			if (!saved && !options.force && !options.period && await deps.api.hasAnalysis(companyId)) return
			if (!saved?.key) {
				saved = { key: deps.uuid() }
				deps.storage.setItem(storageKey, JSON.stringify(saved))
			}
			progress('Анализируем новости компании… Это может занять несколько минут.')
			let task: Preparation
			if (saved.requestId) {
				task = await deps.api.status(companyId, saved.requestId)
			} else {
				task = await deps.api.start(companyId, saved.key, options.period)
				saved.requestId = task.request_id
				deps.storage.setItem(storageKey, JSON.stringify(saved))
			}
			const deadline = deps.now() + (deps.timeoutMs ?? 15 * 60_000)
			while (true) {
				if (task.status === 'failed') {
					deps.storage.removeItem(storageKey)
					throw new Error(task.error?.message || 'Не удалось подготовить аналитику. Попробуйте ещё раз.')
				}
				if (task.status === 'ready') {
					progress('Анализ готов. Загружаем новости и карточки…')
					const sync = await deps.api.sync(task.request_id)
					if (sync.state === 'synced') {
						deps.storage.removeItem(storageKey)
						return task.request_id
					}
					if (sync.state === 'blocked') {
						throw new Error('Анализ готов, но не удалось загрузить его в хранилище. Сообщите об ошибке администратору.')
					}
				}
				if (deps.now() >= deadline) {
					throw new Error('Анализ ещё готовится. Нажмите «Обновить» позже — новое задание не будет создано.')
				}
				await deps.sleep()
				if (task.status !== 'ready') task = await deps.api.status(companyId, task.request_id)
			}
		})().finally(() => running.delete(storageKey))
		running.set(storageKey, { promise, listeners })
		return promise
	}
}

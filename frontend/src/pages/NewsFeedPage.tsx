import { useCallback, useEffect, useState, useRef, useId } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, RefreshCw } from 'feather-icons-react'
import type { NewsFeedItem, TimePeriod } from '@/types/news'
import {
	fetchNewsFeed,
	sendFeedAction,
	type FeedAction,
} from '@/services/newsService'
import { NewsFeedCard } from '@/components/news/NewsFeedCard'
import { NewsFeedSkeleton } from '@/components/news/NewsFeedSkeleton'
import { cn } from '@/lib/utils'
import okoLogoAi from '@/assets/oko-logo-ai.svg'
import { revalidatePresentation, analysisErrorMessage, triggerPeriodReport } from '@/services/preparationService'
import { getSavedActiveCompanyId, isSavedCompanyAddedByInn } from '@/services/profileService'
import {
	createFeedExclusionSnapshot,
	feedExclusionStorageKey,
	feedSessionSnapshotKey,
	mergeFeedWithExclusionSnapshots,
	readFeedExclusionSnapshots,
	upsertFeedExclusionSnapshot,
	writeFeedExclusionSnapshots,
} from '@/services/feedExclusions'
import { AnalysisNotice } from '@/components/analytics/AnalysisNotice'

const PERIOD_OPTIONS: { value: TimePeriod; label: string }[] = [
	{ value: '24h', label: '24 ч' },
	{ value: '3d', label: '3 д' },
	{ value: '7d', label: '7 д' },
]

const PAGE_SIZE = 10

export const NewsFeedPage = () => {
	const navigate = useNavigate()
	const [items, setItems] = useState<NewsFeedItem[]>([])
	const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
	const [period, setPeriod] = useState<TimePeriod>(() =>
		PERIOD_OPTIONS.find(option => option.value === localStorage.getItem('selected_period'))?.value ?? '7d',
	)
	const [isLoading, setIsLoading] = useState(true)
	const [isRefreshing, setIsRefreshing] = useState(false)
	const [periodDropdownOpen, setPeriodDropdownOpen] = useState(false)
	const dropdownRef = useRef<HTMLDivElement>(null)
	const requestSequence = useRef(0)
	const actionPending = useRef(false)
	const [isApplyingAction, setIsApplyingAction] = useState(false)
	const feedSessionId = useId()
	const [preparationMessage, setPreparationMessage] = useState('')
	const [error, setError] = useState('')
	const isInnCompany = isSavedCompanyAddedByInn()

	// Берем реальный ID активной компании из localStorage
	const activeCompanyId = getSavedActiveCompanyId()

	// Появление user_id меняет только ключ кеша, а не загрузку ленты.
	const getExclusionStorageKey = useCallback((userId = localStorage.getItem('user_id')) => {
		if (!activeCompanyId) return null
		const sessionKey = feedSessionSnapshotKey(feedSessionId, activeCompanyId)
		const userKey = feedExclusionStorageKey(userId, activeCompanyId)
		if (!userKey) return sessionKey

		const sessionSnapshots = readFeedExclusionSnapshots(localStorage, sessionKey)
		if (sessionSnapshots.length) {
			const saved = readFeedExclusionSnapshots(localStorage, userKey)
			writeFeedExclusionSnapshots(localStorage, userKey, sessionSnapshots.reduce(upsertFeedExclusionSnapshot, saved))
			writeFeedExclusionSnapshots(localStorage, sessionKey, [])
		}
		return userKey
	}, [activeCompanyId, feedSessionId])

	const mergeSavedFeed = useCallback((serverItems: NewsFeedItem[], selectedPeriod: TimePeriod) => {
		const exclusionStorageKey = getExclusionStorageKey()
		const merged = mergeFeedWithExclusionSnapshots(
			serverItems,
			readFeedExclusionSnapshots(localStorage, exclusionStorageKey),
			selectedPeriod,
		)
		writeFeedExclusionSnapshots(localStorage, exclusionStorageKey, merged.snapshots)
		return merged.items
	}, [getExclusionStorageKey])

	const loadFeed = useCallback(async (selectedPeriod: TimePeriod, force = false) => {
		if (actionPending.current) return
		const sequence = ++requestSequence.current
		if (!activeCompanyId || isInnCompany) { setIsLoading(false); setItems([]); return }
		setError('')
		setIsLoading(!force)
		setIsRefreshing(true)
		if (!force) {
			setItems([])
			setVisibleCount(PAGE_SIZE)
		}

		try {
			if (force) await revalidatePresentation(activeCompanyId, true)
			const data = await fetchNewsFeed(activeCompanyId, selectedPeriod)
			if (sequence === requestSequence.current) setItems(mergeSavedFeed(data, selectedPeriod))
			if (!force) void revalidatePresentation(activeCompanyId).then(async updated => {
				if (!updated || sequence !== requestSequence.current) return
				const refreshed = await fetchNewsFeed(activeCompanyId, selectedPeriod)
				if (sequence === requestSequence.current) setItems(mergeSavedFeed(refreshed, selectedPeriod))
			}).catch(() => undefined)
		} catch (error) {
			console.error('Ошибка при загрузке ленты:', error)
			if (sequence === requestSequence.current) setError(analysisErrorMessage(error))
		} finally {
			if (sequence === requestSequence.current) {
				setPreparationMessage('')
				setIsLoading(false)
				setIsRefreshing(false)
			}
		}
	}, [activeCompanyId, isInnCompany, mergeSavedFeed])

	useEffect(() => {
		localStorage.setItem('selected_period', period)
		if (!activeCompanyId) { navigate('/profile', { replace: true }); return }
		// eslint-disable-next-line react-hooks/set-state-in-effect -- запуск загрузки ленты для нового периода
		void loadFeed(period)
		// eslint-disable-next-line react-hooks/exhaustive-deps -- номер запроса, а не ссылка на DOM
		return () => { requestSequence.current++ }
	}, [period, activeCompanyId, loadFeed, navigate])

	useEffect(() => {
		const handleClickOutside = (e: MouseEvent) => {
			if (
				dropdownRef.current &&
				!dropdownRef.current.contains(e.target as Node)
			) {
				setPeriodDropdownOpen(false)
			}
		}
		if (periodDropdownOpen)
			document.addEventListener('mousedown', handleClickOutside)
		return () => document.removeEventListener('mousedown', handleClickOutside)
	}, [periodDropdownOpen])

	const handleDiscussSingleNews = (item: NewsFeedItem) => {
		const params = new URLSearchParams({ contextFeedItemId: item.id, title: item.title })
		if (item.cardId && item.cardRevision) {
			params.set('cardId', item.cardId)
			params.set('revision', String(item.cardRevision))
			if (item.contextVersion) params.set('contextVersion', item.contextVersion)
		}
		navigate(`/ai?${params}`, { state: { autoQuestionId: crypto.randomUUID() } })
	}

	const handleFeedAction = async (item: NewsFeedItem, action: FeedAction, position: number) => {
		if (!activeCompanyId || isRefreshing || actionPending.current) return
		actionPending.current = true
		setIsApplyingAction(true)
		setPeriodDropdownOpen(false)
		setError('')
		const sequence = ++requestSequence.current
		const isCurrentFeed = () => sequence === requestSequence.current &&
			getSavedActiveCompanyId() === activeCompanyId
		const actionUserId = localStorage.getItem('user_id')

		try {
			await sendFeedAction(activeCompanyId, item.id, action)
			const userId = actionUserId ?? (isCurrentFeed() ? localStorage.getItem('user_id') : null)
			const exclusionStorageKey = getExclusionStorageKey(userId)
			const changesExclusion = action === 'hide' || action === 'unhide'
			const update = changesExclusion
				? { excluded: action === 'hide' }
				: { pinned: action === 'pin' }
			const snapshots = readFeedExclusionSnapshots(localStorage, exclusionStorageKey)
			const previous = snapshots.find(snapshot => snapshot.item.id === item.id)
			const snapshot = changesExclusion
				? createFeedExclusionSnapshot(item, action === 'hide', position, period)
				: previous && { ...previous, item: { ...previous.item, ...update } }
			if (snapshot) {
				writeFeedExclusionSnapshots(localStorage, exclusionStorageKey, upsertFeedExclusionSnapshot(snapshots, snapshot))
			}
			if (!isCurrentFeed()) return
			if (snapshot) {
				setItems(current => current.map(row => row.id === item.id ? { ...row, ...update } : row))
			}

			const updated = await fetchNewsFeed(activeCompanyId, period)
			if (isCurrentFeed()) setItems(mergeSavedFeed(updated, period))
		} catch (error) {
			if (isCurrentFeed()) setError(analysisErrorMessage(error))
		} finally {
			actionPending.current = false
			setIsApplyingAction(false)
		}
	}

	const handleGeneratePeriodReport = async () => {
		if (!activeCompanyId || actionPending.current) return
		setError('')
		setIsRefreshing(true)
		setPreparationMessage('Анализируем новости компании… Это может занять несколько минут.')
		try {
			const requestId = await triggerPeriodReport(activeCompanyId, period)
			const params = new URLSearchParams({ period })
			if (requestId) params.set('requestId', requestId)
			navigate(`/analytics?${params}`)
		} catch (error) { setError(analysisErrorMessage(error)) }
		finally { setIsRefreshing(false); setPreparationMessage('') }
	}

	const currentPeriodLabel =
		PERIOD_OPTIONS.find(p => p.value === period)?.label ?? '7 д'

	const visibleItems = items.slice(0, visibleCount)
	const hasMore = visibleCount < items.length

	return (
			<div className='max-w-5xl mx-auto'>
				<AnalysisNotice message={preparationMessage} error={error} onRetry={() => loadFeed(period)} />
				{isInnCompany && <AnalysisNotice message='Для компаний, добавленных по ИНН, новости и ML-аналитика пока недоступны.' />}
				<section className='summary-section'>
					{/* Верхняя панель: Заголовок + фильтр времени слева, кнопки справа */}
					<div className='flex flex-wrap items-center justify-between gap-4 mb-5'>
						<div className='flex items-center gap-2 text-xl font-semibold text-[#222224]'>
							<h1>Лента новостей</h1>
							<span className='text-neutral-400'>•</span>

							{/* Селектор периода (24 ч / 3 д / 7 д) */}
							<div className='relative' ref={dropdownRef}>
								<button
									type='button'
									onClick={() => setPeriodDropdownOpen(prev => !prev)}
									disabled={isApplyingAction}
									className='inline-flex items-center gap-1 text-lg font-medium text-[#222224] hover:text-[#EF3124] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
								>
									<span>{currentPeriodLabel}</span>
									<ChevronDown
										className={cn(
											'w-4 h-4 transition-transform duration-200',
											periodDropdownOpen && 'rotate-180',
										)}
									/>
								</button>

								{periodDropdownOpen && (
									<div className='absolute left-0 overflow-hidden top-8 z-20 w-24 rounded-xl bg-white shadow-lg border border-neutral-200/80 text-sm font-normal'>
										{PERIOD_OPTIONS.map(opt => (
											<button
												key={opt.value}
												type='button'
												onClick={() => {
													setPeriod(opt.value)
													setPeriodDropdownOpen(false)
												}}
												className={cn(
													'w-full text-left px-3 py-1.5 hover:bg-neutral-100 transition-colors cursor-pointer',
													period === opt.value &&
														'text-[#EF3124] font-medium bg-[#FFF0EF]/60',
												)}
											>
												{opt.label}
											</button>
										))}
									</div>
								)}
							</div>
						</div>

						{/* Правые кнопки: Обновить + Отчет за период */}
						<div className='flex items-center gap-2'>
							<button
								type='button'
								onClick={() => loadFeed(period, true)}
								disabled={isRefreshing || isApplyingAction}
								title='Обновить ленту новостей'
								className='w-8 h-8 rounded-[12px] border border-neutral-300 inline-flex items-center justify-center text-neutral-700 hover:border-[#222224] hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50'
							>
								<RefreshCw
									className={cn('w-3.5 h-3.5', (isRefreshing || isApplyingAction) && 'animate-spin')}
								/>
							</button>
							<div className='ai-button-container'>
								<button
									type='button'
									onClick={handleGeneratePeriodReport}
									disabled={isRefreshing || isApplyingAction || isInnCompany}
									className='ai-button'
								>
									<img
										src={okoLogoAi}
										alt=''
										className='w-3.5 h-3.5 mb-1 object-contain shrink-0'
									/>
									<span className='bg-oko-gradient bg-clip-text text-transparent font-medium leading-normal'>
										Отчет за период
									</span>
								</button>
							</div>
						</div>
					</div>

					{/* Список новостей или состояния загрузки/пустоты */}
					{(error && !items.length) || isInnCompany ? null : isLoading ? (
						// 1. Состояние загрузки
						<NewsFeedSkeleton count={10} />
					) : items.length === 0 ? (
						// 2. Состояние, когда новостей нет
						<div className='bg-white rounded-2xl p-12 text-center border border-neutral-100 flex flex-col items-center justify-center min-h-[70vh]'>
							<div className='w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mb-4'>
								<span className='text-2xl'>📰</span>
							</div>
							<h3 className='text-lg font-semibold text-[#222224] mb-2'>
								Новостей пока нет
							</h3>
							<p className='text-sm text-neutral-500 max-w-sm'>
								За выбранный период ({currentPeriodLabel}) релевантных новостей
								не найдено. Попробуйте изменить период или обновить список позже.
							</p>
							{period !== '7d' && <button type='button' className='mt-4 underline' onClick={() => setPeriod('7d')}>Показать за 7 дней</button>}
						</div>
					) : (
						// 3. Рендер списка новостей
						<div className='flex flex-col gap-3'>
							{visibleItems.map((item, index) => (
								<NewsFeedCard
									key={item.id}
									item={item}
									index={index}
									actionsDisabled={isRefreshing || isApplyingAction}
									onAction={action => handleFeedAction(item, action, index)}
									onDiscussWithAi={handleDiscussSingleNews}
								/>
							))}

							{/* Кнопка подгрузки по 10 штук */}
							{hasMore && (
								<div className='pt-3 flex justify-center'>
									<button
										type='button'
									onClick={() => setVisibleCount(count => count + PAGE_SIZE)}
										className='px-6 py-2.5 rounded-xl bg-white border border-neutral-200/90 text-sm font-medium text-[#222224] hover:border-[#EF3124] hover:text-[#EF3124] transition-colors cursor-pointer'
									>
										Показать еще
									</button>
								</div>
							)}
						</div>
					)}
				</section>
			</div>
	)
}

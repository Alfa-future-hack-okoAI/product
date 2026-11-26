import type { NewsFeedItem, TimePeriod } from '@/types/news'

export interface FeedExclusionSnapshot {
	item: NewsFeedItem
	excluded: boolean
	position: number
	period: TimePeriod
	savedAt: number
}

export interface FeedSnapshotStorage {
	getItem: (key: string) => string | null
	setItem: (key: string, value: string) => void
}

const PERIOD_MS: Record<TimePeriod, number> = {
	'24h': 24 * 60 * 60 * 1000,
	'3d': 3 * 24 * 60 * 60 * 1000,
	'7d': 7 * 24 * 60 * 60 * 1000,
}

const memorySnapshots = new Map<string, FeedExclusionSnapshot[]>()

export const feedExclusionStorageKey = (userId: string | null, companyId: string): string | null =>
	userId ? `oko:feed-exclusions:${encodeURIComponent(userId)}:${encodeURIComponent(companyId)}` : null

export const feedSessionSnapshotKey = (scopeId: string, companyId: string): string =>
	`oko:feed-session:${encodeURIComponent(scopeId)}:${encodeURIComponent(companyId)}`

export const readFeedExclusionSnapshots = (
	storage: FeedSnapshotStorage,
	key: string | null,
): FeedExclusionSnapshot[] => {
	if (!key) return []
	if (key.startsWith('oko:feed-session:')) return memorySnapshots.get(key) ?? []
	const fallback = memorySnapshots.get(key)
	if (fallback) return fallback
	let stored: FeedExclusionSnapshot[] = []
	let storageAvailable = true
	try {
		const parsed = JSON.parse(storage.getItem(key) ?? 'null') as { records?: unknown }
		if (Array.isArray(parsed?.records)) stored = parsed.records.filter(isFeedSnapshot)
	} catch {
		storageAvailable = false
	}
	if (!storageAvailable) return memorySnapshots.get(key) ?? []
	const recordsById = new Map(stored.map(record => [record.item.id, record]))
	for (const record of memorySnapshots.get(key) ?? []) recordsById.set(record.item.id, record)
	return Array.from(recordsById.values())
}

const isFeedSnapshot = (record: unknown): record is FeedExclusionSnapshot => {
	if (record === null || typeof record !== 'object') return false
	const value = record as Partial<FeedExclusionSnapshot>
	return typeof value.excluded === 'boolean' &&
		typeof value.position === 'number' &&
		typeof value.savedAt === 'number' &&
		(value.period === '24h' || value.period === '3d' || value.period === '7d') &&
		typeof value.item?.id === 'string'
}

export const writeFeedExclusionSnapshots = (
	storage: FeedSnapshotStorage,
	key: string | null,
	snapshots: FeedExclusionSnapshot[],
): void => {
	if (!key) return
	if (key.startsWith('oko:feed-session:')) {
		if (snapshots.length) memorySnapshots.set(key, snapshots)
		else memorySnapshots.delete(key)
		return
	}
	try {
		storage.setItem(key, JSON.stringify({ records: snapshots }))
		memorySnapshots.delete(key)
	} catch {
		memorySnapshots.set(key, snapshots)
	}
}

export const upsertFeedExclusionSnapshot = (
	snapshots: FeedExclusionSnapshot[],
	snapshot: FeedExclusionSnapshot,
): FeedExclusionSnapshot[] => [
	...snapshots.filter(record => record.item.id !== snapshot.item.id),
	snapshot,
]

export const createFeedExclusionSnapshot = (
	item: NewsFeedItem,
	excluded: boolean,
	position: number,
	period: TimePeriod,
): FeedExclusionSnapshot => ({
	item: { ...item, excluded },
	excluded,
	position,
	period,
	savedAt: Date.now(),
})

const publicationAge = (snapshot: FeedExclusionSnapshot, now: number): number | null => {
	const publishedAt = snapshot.item.publishedAtIso
	if (!publishedAt) return null
	const timestamp = Date.parse(publishedAt)
	return Number.isFinite(timestamp) ? now - timestamp : null
}

const canRetain = (snapshot: FeedExclusionSnapshot, now: number): boolean => {
	const age = publicationAge(snapshot, now)
	if (age !== null) return age >= -5 * 60 * 1000 && age <= PERIOD_MS['7d']
	const savedAge = now - snapshot.savedAt
	return savedAge >= 0 && savedAge <= PERIOD_MS['7d']
}

const isInPeriod = (snapshot: FeedExclusionSnapshot, period: TimePeriod, now: number): boolean => {
	const age = publicationAge(snapshot, now)
	if (age === null) return snapshot.period === period
	return age >= -5 * 60 * 1000 && age <= PERIOD_MS[period]
}

export const mergeFeedWithExclusionSnapshots = (
	items: NewsFeedItem[],
	snapshots: FeedExclusionSnapshot[],
	period: TimePeriod,
	now = Date.now(),
): { items: NewsFeedItem[]; snapshots: FeedExclusionSnapshot[] } => {
	const retained = snapshots.filter(snapshot => canRetain(snapshot, now))
	const serverIds = new Set(items.map(item => item.id))
	// BI excludes hidden news from the feed. A returned row takes precedence.
	const missing = retained.filter(snapshot => !serverIds.has(snapshot.item.id))
	const inPeriod = missing
		.filter(snapshot => isInPeriod(snapshot, period, now))
		.sort((a, b) => a.position - b.position || a.item.id.localeCompare(b.item.id))

	const merged = [...items]
	for (const snapshot of inPeriod) {
		const position = Math.max(0, Math.min(snapshot.position, merged.length))
		merged.splice(position, 0, { ...snapshot.item, excluded: snapshot.excluded })
	}

	return {
		items: merged,
		snapshots: missing,
	}
}

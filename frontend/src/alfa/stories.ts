import type { HighlightItem } from '@/types/analytics'
import type { DigestEntry, DigestEntryCard } from '@/types/ai'

// Сторис виджета «Альфа Око» на главной Альфа-Бизнеса: одна карточка — один экран.
// Заголовок — что сделать (крючок), строка под ним — что случилось. Порядок карточек задаёт API.

export interface AlfaStory {
	id: string
	newsId: string
	title: string
	revision: number
	contextVersion: string
	tone: 'risk' | 'opportunity' | 'neutral'
	label: string
	hook: string
	what: string
}

export const MAX_STORIES = 3

const LABELS: Record<string, string> = {
	high_risk: 'Высокий риск',
	risk: 'Риск',
	opportunity: 'Возможность',
	unaccounted: 'Стоит учесть',
}

const clean = (value: unknown): string =>
	typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().replace(/[.;:,]+$/u, '') : ''

const sameText = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

const HOOK_MAX = 90
const LABEL_MAX = 56

// Полное действие роли длинное (около 190 знаков) — для заголовка берётся его первая смысловая часть.
// Короткая плашка ML (brief.action) не режется.
export function shorten(text: string, max = HOOK_MAX): string {
	if (text.length <= max) return text
	const cuts = [' (', ', ', ' — ', '; ', ': ', ' и ']
		.map(mark => text.indexOf(mark, 25))
		.filter(at => at > 0 && at <= max)
	const at = cuts.length ? Math.min(...cuts) : text.lastIndexOf(' ', max)
	return at > 0 ? text.slice(0, at).replace(/[.;:,]+$/u, '') : text.slice(0, max)
}

export function toStory(item: HighlightItem): AlfaStory | null {
	const brief = item.roleView?.brief
	const action = clean(brief?.action) || shorten(clean(item.roleView?.actions?.[0]?.text) || clean(item.claims?.actions?.[0]?.text))
	const happened = clean(brief?.whatHappened) || clean(brief?.summary) || shorten(clean(item.eventSummary) || clean(item.title), 140)
	// Без действия крючком становится само событие, а под ним — заголовок новости
	const hook = shorten(action || happened, HOOK_MAX)
	let what = action ? happened : clean(item.title)
	if (!hook) return null
	if (sameText(what, hook)) what = ''
	return {
		id: item.id,
		newsId: item.newsId,
		title: item.title,
		revision: item.revision,
		contextVersion: item.contextVersion,
		tone: item.status === 'opportunity' ? 'opportunity' : item.status === 'high_risk' || item.status === 'risk' ? 'risk' : 'neutral',
		label: shorten(clean(item.statusLabel) || LABELS[item.status] || 'Новость', LABEL_MAX),
		hook,
		what,
	}
}

export function selectStories(highlights: HighlightItem[], max = MAX_STORIES): AlfaStory[] {
	const stories = highlights.map(toStory).filter((story): story is AlfaStory => story !== null)
	return stories.slice(0, max)
}

function digestCardToStory(
	card: DigestEntryCard | null | undefined,
	fallbackTone: AlfaStory['tone'],
): AlfaStory | null {
	if (!card || typeof card !== 'object') return null
	const id = clean(card.cardId)
	const newsId = clean(card.newsId)
	const title = clean(card.title)
	const action = clean(card.check)
	const hook = shorten(action || title, HOOK_MAX)
	// Digest cards without both identifiers cannot safely open the corresponding chat context.
	if (!id || !newsId || !hook) return null

	const status = clean(card.status).toLowerCase()
	const tone: AlfaStory['tone'] = status === 'opportunity'
		? 'opportunity'
		: status === 'high_risk' || status === 'risk'
			? 'risk'
			: status === 'unaccounted'
				? 'neutral'
				: fallbackTone
	const label = shorten(clean(card.statusLabel) || LABELS[status] || 'Новость', LABEL_MAX)
	const what = clean(card.whatHappened) || clean(card.forCompany)
	const contextVersion = (card as DigestEntryCard & { contextVersion?: unknown }).contextVersion
	const revision = typeof card.revision === 'number' && Number.isFinite(card.revision) ? card.revision : 0

	return {
		id,
		newsId,
		title: title || hook,
		revision,
		contextVersion: typeof contextVersion === 'string' ? clean(contextVersion) : '',
		tone,
		label,
		hook,
		what: sameText(hook, what) ? '' : shorten(what, 140),
	}
}

// Preserve the same ordering as AiDigestBlock: risks first, then opportunities.
export function selectDigestStories(entry: DigestEntry | null | undefined): AlfaStory[] {
	if (!entry) return []
	const risks = Array.isArray(entry.risks?.cards) ? entry.risks.cards : []
	const opportunities = Array.isArray(entry.opportunities?.cards) ? entry.opportunities.cards : []
	return [
		...risks.map(card => digestCardToStory(card, 'risk')),
		...opportunities.map(card => digestCardToStory(card, 'opportunity')),
	].filter((story): story is AlfaStory => story !== null).slice(0, MAX_STORIES)
}

// Ссылка в Око на разговор о карточке: /alfa/connect выбирает компанию и передаёт параметры в чат
export function storyChatParams(story: AlfaStory): string {
	const params = new URLSearchParams({ contextFeedItemId: story.newsId, title: story.title })
	if (story.id && story.revision > 0) {
		params.set('cardId', story.id)
		params.set('revision', String(story.revision))
		if (story.contextVersion) params.set('contextVersion', story.contextVersion)
	}
	return params.toString()
}

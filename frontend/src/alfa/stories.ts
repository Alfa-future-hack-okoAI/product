import type { HighlightItem } from '@/types/analytics'

// Сторис виджета «Альфа Око» на главной Альфа-Бизнеса: одна карточка — один экран.
// Заголовок — что сделать (крючок), строка под ним — что случилось. Первой идёт топовая карточка сводки,
// затем следующие по рангу; лучшая возможность попадает в показ, даже если по рангу она ниже.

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

export const MAX_STORIES = 4

const LABELS: Record<string, string> = {
	high_risk: 'Высокий риск',
	risk: 'Риск',
	opportunity: 'Возможность',
	unaccounted: 'Стоит учесть',
}

const clean = (value: unknown): string =>
	typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().replace(/[.;:,]+$/u, '') : ''

const sameText = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

export function toStory(item: HighlightItem): AlfaStory | null {
	const brief = item.roleView?.brief
	const action = clean(brief?.action) || clean(item.roleView?.actions?.[0]?.text) || clean(item.claims?.actions?.[0]?.text)
	const happened = clean(brief?.whatHappened) || clean(item.eventSummary) || clean(item.title)
	// Без действия крючком становится само событие, а под ним — заголовок новости
	const hook = action || happened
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
		label: LABELS[item.status] ?? 'Новость',
		hook,
		what,
	}
}

export function selectStories(highlights: HighlightItem[], max = MAX_STORIES): AlfaStory[] {
	const stories = highlights.map(toStory).filter((story): story is AlfaStory => story !== null)
	const shown = stories.slice(0, max)
	const opportunity = stories.find(story => story.tone === 'opportunity')
	if (opportunity && !shown.includes(opportunity)) shown[shown.length - 1] = opportunity
	return shown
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

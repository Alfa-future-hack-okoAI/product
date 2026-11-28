import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/alfa/stories.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const { selectDigestStories, selectStories, storyChatParams, shorten } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

const item = (id, status, extra = {}) => ({
	id, newsId: 'n' + id, title: 'Заголовок ' + id, revision: 2, contextVersion: 'v1', status,
	eventSummary: 'Событие ' + id, claims: { actions: [] }, roleView: null, ...extra,
})
const digestCard = (cardId, status, extra = {}) => ({
	cardId, newsId: 'n-' + cardId, title: 'Заголовок ' + cardId, status, level: '', statusLabel: '', revision: 3, ...extra,
})
const digestEntry = (risks = [], opportunities = []) => ({
	risks: { text: null, cards: risks }, opportunities: { text: null, cards: opportunities },
})

test('the hook is the short action from the brief, the line under it is what happened', () => {
	const [story] = selectStories([item('a', 'high_risk', {
		statusLabel: 'Актуальный риск',
		roleView: { title: 'ФД', forYou: [], actions: [{ text: 'Длинное действие' }],
			brief: { action: 'Проверьте дату пересмотра ставки по кредиту.', whatHappened: 'ЦБ сохранил ключевую ставку' } },
	})])
	assert.equal(story.hook, 'Проверьте дату пересмотра ставки по кредиту')
	assert.equal(story.what, 'ЦБ сохранил ключевую ставку')
	assert.equal(story.label, 'Актуальный риск')
	assert.equal(story.tone, 'risk')
})

test('business impact fallback uses brief summary before older event details and caps long hooks and labels', () => {
	const action = 'Поручите финансовому блоку проверить условия действующего кредита (фиксированная или плавающая ставка, даты пересмотра) и оценить целесообразность фиксации ставки'
	const [story] = selectStories([item('a', 'high_risk', {
		statusLabel: 'Очень длинная метка статуса карточки, которую нужно уместить в интерфейс без перегиба',
		eventSummary: 'Старое описание события',
		roleView: { title: '', forYou: [], actions: [], brief: { action, summary: 'Краткая сводка из brief' } },
	})])
	assert.equal(story.hook, shorten(action))
	assert.equal(story.what, 'Краткая сводка из brief')
	assert.ok(story.label.length <= 56)
})

test('without an action the event becomes the hook and the news title goes under it', () => {
	const [story] = selectStories([item('a', 'unaccounted')])
	assert.equal(story.hook, 'Событие a')
	assert.equal(story.what, 'Заголовок a')
})

test('highlight fallback keeps backend ordering and defaults to three stories', () => {
	const highlights = ['1', '2', '3', '4', '5'].map(id => item(id, 'high_risk'))
	highlights.push(item('6', 'opportunity'))
	const ids = selectStories(highlights).map(story => story.id)
	assert.deepEqual(ids, ['1', '2', '3'])
	assert.deepEqual(selectStories(highlights, 4).map(story => story.id), ['1', '2', '3', '4'])
	assert.deepEqual(selectStories([item('1', 'opportunity'), item('2', 'high_risk')]).map(s => s.id), ['1', '2'])
	assert.deepEqual(selectStories([]), [])
})

test('digest stories follow chat order, cap at three, and use concise action and description fields', () => {
	const stories = selectDigestStories(digestEntry([
		digestCard('r1', 'high_risk', {
			statusLabel: 'Критичный риск', check: 'Проверьте ставку', whatHappened: 'ЦБ сохранил ставку', forCompany: 'Это влияет на кредит',
		}),
		digestCard('r2', 'unaccounted', { check: '', title: 'Сверьте поставщика', forCompany: 'Обновились условия поставки' }),
	], [
		digestCard('o1', 'opportunity', { check: 'Оцените льготу', whatHappened: 'Появилась новая льгота' }),
		digestCard('o2', 'opportunity'),
	]))

	assert.deepEqual(stories.map(story => story.id), ['r1', 'r2', 'o1'])
	assert.equal(stories[0].hook, 'Проверьте ставку')
	assert.equal(stories[0].what, 'ЦБ сохранил ставку')
	assert.equal(stories[0].label, 'Критичный риск')
	assert.equal(stories[1].hook, 'Сверьте поставщика')
	assert.equal(stories[1].what, 'Обновились условия поставки')
	assert.equal(stories[2].label, 'Возможность')
})

test('digest selector skips rows without safe links or any usable title and does not invent fallback stories', () => {
	const entry = digestEntry([
		digestCard('missing-news', 'high_risk', { newsId: null }),
		digestCard('', 'risk'),
		digestCard('missing-title', 'risk', { title: '', check: '' }),
	])
	assert.deepEqual(selectDigestStories(entry), [])
	assert.deepEqual(selectDigestStories(null), [])
	assert.deepEqual(selectDigestStories(undefined), [])
})

test('chat link carries the card so the chat opens a conversation about it', () => {
	const [story] = selectStories([item('c1', 'high_risk')])
	const params = new URLSearchParams(storyChatParams(story))
	assert.equal(params.get('contextFeedItemId'), 'nc1')
	assert.equal(params.get('cardId'), 'c1')
	assert.equal(params.get('revision'), '2')
})

test('digest chat link preserves the API card, revision, and context version', () => {
	const [story] = selectDigestStories(digestEntry([digestCard('digest-card', 'risk', {
		title: 'Заголовок из дайджеста', check: 'Проверьте договор', revision: 7, contextVersion: 'ctx-v9',
	})]))
	const params = new URLSearchParams(storyChatParams(story))
	assert.equal(params.get('contextFeedItemId'), 'n-digest-card')
	assert.equal(params.get('title'), 'Заголовок из дайджеста')
	assert.equal(params.get('cardId'), 'digest-card')
	assert.equal(params.get('revision'), '7')
	assert.equal(params.get('contextVersion'), 'ctx-v9')
})

test('a long role action is cut at its first clause, the short brief is kept whole', () => {
	const long = 'Поручите финансовому блоку проверить условия действующего кредита (фиксированная или плавающая ставка, даты пересмотра) и оценить целесообразность фиксации ставки'
	assert.equal(shorten(long), 'Поручите финансовому блоку проверить условия действующего кредита')
	const [story] = selectStories([item('a', 'high_risk', { roleView: { title: '', forYou: [], actions: [{ text: long }] } })])
	assert.equal(story.hook, 'Поручите финансовому блоку проверить условия действующего кредита')
	assert.equal(shorten('Коротко'), 'Коротко')
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/alfa/stories.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const { selectStories, storyChatParams, shorten } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

const item = (id, status, extra = {}) => ({
	id, newsId: 'n' + id, title: 'Заголовок ' + id, revision: 2, contextVersion: 'v1', status,
	eventSummary: 'Событие ' + id, claims: { actions: [] }, roleView: null, ...extra,
})

test('the hook is the short action from the brief, the line under it is what happened', () => {
	const [story] = selectStories([item('a', 'high_risk', {
		roleView: { title: 'ФД', forYou: [], actions: [{ text: 'Длинное действие' }],
			brief: { action: 'Проверьте дату пересмотра ставки по кредиту.', whatHappened: 'ЦБ сохранил ключевую ставку' } },
	})])
	assert.equal(story.hook, 'Проверьте дату пересмотра ставки по кредиту')
	assert.equal(story.what, 'ЦБ сохранил ключевую ставку')
	assert.equal(story.label, 'Высокий риск')
	assert.equal(story.tone, 'risk')
})

test('without an action the event becomes the hook and the news title goes under it', () => {
	const [story] = selectStories([item('a', 'unaccounted')])
	assert.equal(story.hook, 'Событие a')
	assert.equal(story.what, 'Заголовок a')
})

test('top card goes first and the best opportunity is always shown', () => {
	const highlights = ['1', '2', '3', '4', '5'].map(id => item(id, 'high_risk'))
	highlights.push(item('6', 'opportunity'))
	const ids = selectStories(highlights).map(story => story.id)
	assert.deepEqual(ids, ['1', '2', '3', '6'])
	assert.deepEqual(selectStories([item('1', 'opportunity'), item('2', 'high_risk')]).map(s => s.id), ['1', '2'])
	assert.deepEqual(selectStories([]), [])
})

test('chat link carries the card so the chat opens a conversation about it', () => {
	const [story] = selectStories([item('c1', 'high_risk')])
	const params = new URLSearchParams(storyChatParams(story))
	assert.equal(params.get('contextFeedItemId'), 'nc1')
	assert.equal(params.get('cardId'), 'c1')
	assert.equal(params.get('revision'), '2')
})

test('a long role action is cut at its first clause, the short brief is kept whole', () => {
	const long = 'Поручите финансовому блоку проверить условия действующего кредита (фиксированная или плавающая ставка, даты пересмотра) и оценить целесообразность фиксации ставки'
	assert.equal(shorten(long), 'Поручите финансовому блоку проверить условия действующего кредита')
	const [story] = selectStories([item('a', 'high_risk', { roleView: { title: '', forYou: [], actions: [{ text: long }] } })])
	assert.equal(story.hook, 'Поручите финансовому блоку проверить условия действующего кредита')
	assert.equal(shorten('Коротко'), 'Коротко')
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

const source = readFileSync(new URL('../src/services/contacts.ts', import.meta.url), 'utf8')
const code = ts.transpileModule(source, {
	compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
}).outputText
const contacts = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

const content = { title: 'ЦБ сохранил ставку', summary: 'Кредит не подешевеет', action: 'Проверьте график платежей', url: 'https://demo.test/a' }

test('forward text carries the gist itself, link last', () => {
	assert.equal(contacts.forwardText(content), 'ЦБ сохранил ставку\n\nКредит не подешевеет\n\nЧто сделать: Проверьте график платежей\n\nhttps://demo.test/a')
	assert.equal(contacts.forwardText({ title: 'T', url: 'u' }), 'T\n\nu')
})

test('email opens a letter, phone opens an SMS with the same text', () => {
	const mail = contacts.forwardHref({ id: '1', name: 'Бухгалтер', address: 'buh@firm.test' }, content)
	assert.ok(mail.startsWith('mailto:buh%40firm.test?subject='))
	assert.ok(decodeURIComponent(mail).includes('Что сделать: Проверьте график платежей'))
	const sms = contacts.forwardHref({ id: '2', name: 'Юрист', address: '+7 (905) 123-45-67' }, content)
	assert.ok(sms.startsWith('sms:+79051234567?body='))
})

test('address validation', () => {
	assert.ok(contacts.isEmail('a@b.ru') && !contacts.isEmail('a@b'))
	assert.ok(contacts.isPhone('+7 905 123 45 67') && !contacts.isPhone('12'))
})

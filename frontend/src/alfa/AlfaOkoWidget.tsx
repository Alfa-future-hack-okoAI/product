import { useEffect, useState } from 'react'
import { storyChatParams, type AlfaStory } from './stories'

const SLIDE_MS = 5000

interface AlfaOkoWidgetProps {
	stories: AlfaStory[]
	entryUrl?: string // /alfa/connect: выбрать компанию и открыть Око
	fallback: string // что показать, пока сторис нет: статус загрузки или фрагмент дайджеста
	signedOut?: boolean // кнопка ведёт на вход
}

// Виджет «Альфа Око» на главной Альфа-Бизнеса: сторис по главным карточкам недели.
// Полоски сверху — сколько карточек и какая сейчас; нажатие на полоску или на текст — к следующей;
// «Узнать подробнее» открывает в Око разговор об этой карточке.
export const AlfaOkoWidget = ({ stories, entryUrl, fallback, signedOut = false }: AlfaOkoWidgetProps) => {
	const [index, setIndex] = useState(0)
	const [paused, setPaused] = useState(false)
	const count = stories.length
	const current = count ? stories[index % count] : null
	const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

	useEffect(() => {
		if (count < 2 || paused || reduceMotion) return
		const timer = window.setTimeout(() => setIndex(i => (i + 1) % count), SLIDE_MS)
		return () => window.clearTimeout(timer)
	}, [index, count, paused, reduceMotion])

	const href = current && entryUrl ? `${entryUrl}?${storyChatParams(current)}` : entryUrl

	return (
		<section
			className='alfa-widget alfa-oko'
			aria-roledescription='карусель'
			aria-label='Альфа Око: главное для компании'
			onMouseEnter={() => setPaused(true)}
			onMouseLeave={() => setPaused(false)}
			onFocus={() => setPaused(true)}
			onBlur={() => setPaused(false)}
		>
			<div className='alfa-oko__inner'>
				{count > 1 && (
					<div className='alfa-oko__bars'>
						{stories.map((story, i) => (
							<button
								key={story.id}
								type='button'
								aria-label={`Карточка ${i + 1} из ${count}`}
								aria-current={i === index % count}
								className={i < index % count ? 'is-done' : i === index % count ? 'is-on' : ''}
								onClick={() => setIndex(i)}
							>
								<i key={i === index % count ? `on-${index}` : 'off'}
									style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused || reduceMotion ? 'paused' : 'running' }} />
							</button>
						))}
					</div>
				)}

				{current ? (
					<div
						key={current.id}
						className='alfa-oko__slide'
						aria-live='polite'
						onClick={() => count > 1 && setIndex(i => (i + 1) % count)}
					>
						<div className='alfa-oko__brand'>
							Альфа Око <span aria-hidden='true'>•</span>{' '}
							<span className={`alfa-oko__label alfa-oko__label--${current.tone}`}>{current.label}</span>
						</div>
						<p className='alfa-oko__hook'>{current.hook}</p>
						{current.what && <p className='alfa-oko__what'>{current.what}</p>}
					</div>
				) : (
					<div className='alfa-oko__slide' aria-live='polite'>
						<div className='alfa-oko__brand'>Альфа Око</div>
						<p className='alfa-oko__hook'>Помощь в принятии бизнес-решений</p>
						<p className='alfa-oko__what'>{fallback}</p>
					</div>
				)}

				<a className='alfa-oko__button' href={href} aria-disabled={!href}>
					{current ? 'Узнать подробнее' : signedOut ? 'Войти в Альфа Око' : 'Перейти в Альфа Око'} <span aria-hidden='true'>→</span>
				</a>
			</div>
		</section>
	)
}

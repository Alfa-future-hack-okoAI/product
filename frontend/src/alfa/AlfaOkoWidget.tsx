import { useState, type AnimationEvent } from 'react'
import { storyChatParams, type AlfaStory } from './stories'

const SLIDE_MS = 4000
const PANEL_ID = 'alfa-oko-story-panel'

interface AlfaOkoWidgetProps {
	stories: AlfaStory[]
	entryUrl?: string // /alfa/connect: выбрать компанию и открыть Око
	fallback: string // статус загрузки или сводка, когда историй нет
}

// Виджет «Альфа Око» на главной Альфа-Бизнеса: истории по главным карточкам недели.
export const AlfaOkoWidget = ({ stories, entryUrl, fallback }: AlfaOkoWidgetProps) => {
	const [index, setIndex] = useState(0)
	const count = stories.length
	const activeIndex = count ? index % count : 0
	const current = count ? stories[activeIndex] : null
	const href = entryUrl
		? current
			? `${entryUrl}?${storyChatParams(current)}`
			: entryUrl
		: undefined

	const handleProgressEnd = (event: AnimationEvent<HTMLSpanElement>) => {
		if (event.animationName === 'alfa-oko-progress' && count > 1) {
			setIndex(active => (active + 1) % count)
		}
	}

	const content = current ? (
		<div className='alfa-oko__copy' key={current.id}>
			<p className='alfa-oko__brand'>Альфа Око <span aria-hidden='true'>•</span> {current.label}</p>
			<h2 className='alfa-oko__hook'>{current.hook}</h2>
			{current.what && <p className='alfa-oko__what'>{current.what}</p>}
		</div>
	) : (
		<div className='alfa-oko__copy'>
			<p className='alfa-oko__brand'>Альфа Око</p>
			<p className='alfa-oko__fallback'>{fallback}</p>
		</div>
	)

	return (
		<section
			className='alfa-widget alfa-oko'
			aria-roledescription='карусель'
			aria-label='Альфа Око: главное для компании'
		>
			<div className='alfa-oko__inner'>
				{count > 0 && (
					<div className='alfa-oko__tabs' role='group' aria-label='Истории Альфа Око'>
						{stories.map((story, storyIndex) => (
							<button
								key={story.id}
								type='button'
								aria-label={`История ${storyIndex + 1} из ${count}: ${story.label}`}
								aria-controls={PANEL_ID}
								aria-current={storyIndex === activeIndex ? 'step' : undefined}
								className='alfa-oko__tab'
								onClick={() => setIndex(storyIndex)}
							>
								<span className='alfa-oko__track' aria-hidden='true'>
									<span
										key={storyIndex === activeIndex ? `active-${activeIndex}` : storyIndex}
										className={`alfa-oko__indicator${storyIndex < activeIndex ? ' is-done' : storyIndex === activeIndex ? ' is-filling' : ''}`}
										style={{ animationDuration: `${SLIDE_MS}ms` }}
										onAnimationEnd={handleProgressEnd}
									/>
								</span>
							</button>
						))}
					</div>
				)}

				<div id={PANEL_ID} className='alfa-oko__panel' aria-live='polite'>
					{href ? (
						<a className='alfa-oko__link' href={href}>
							{content}
							<span className='alfa-oko__cta'>
								{current ? 'Узнать подробнее' : 'Перейти в Альфа Око'}
								<span aria-hidden='true'>→</span>
							</span>
						</a>
					) : (
						<div className='alfa-oko__link'>{content}</div>
					)}
				</div>
			</div>
		</section>
	)
}

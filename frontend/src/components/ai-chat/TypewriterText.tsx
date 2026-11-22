import { useState, useEffect, useRef } from 'react'

interface TypewriterTextProps {
	text: string
	speed?: number // мс на 1 символ
	onComplete?: () => void
	className?: string
}

export const TypewriterText = ({
	text,
	speed = 12,
	onComplete,
	className,
}: TypewriterTextProps) => {
	const [displayedCount, setDisplayedCount] = useState(0)
	// onComplete меняет состояние родителя: вызываем его из эффекта, а не внутри setState —
	// иначе React ругается «Cannot update a component while rendering a different component»
	const done = useRef(onComplete)
	useEffect(() => {
		done.current = onComplete
	}, [onComplete])

	useEffect(() => {
		if (!text) return
		let shown = 0
		const interval = setInterval(() => {
			// Печатаем по 2 символа за тик для естественной скорости LLM
			shown = Math.min(shown + 2, text.length)
			setDisplayedCount(shown)
			if (shown >= text.length) {
				clearInterval(interval)
				done.current?.()
			}
		}, speed)

		return () => clearInterval(interval)
	}, [text, speed])

	return <span className={className}>{text.slice(0, displayedCount)}</span>
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

const sourcePreviewClass = 'max-w-[calc(100vw-2rem)] rounded-2xl bg-white border-neutral-200/90 shadow-xl text-[#222224]'

export const SourceListPopover = ({ children, label, title, ariaLabel = title, className, listClassName }: {
	children: ReactNode
	label: string
	title: string
	ariaLabel?: string
	className?: string
	listClassName?: string
}) => {
	const [open, setOpen] = useState(false)
	const openedByHover = useRef(false)
	const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	useEffect(() => () => clearTimeout(closeTimer.current), [])

	const closeOnLeave = () => {
		if (!openedByHover.current) return
		clearTimeout(closeTimer.current)
		closeTimer.current = setTimeout(() => setOpen(false), 150)
	}

	return (
		<Popover open={open} onOpenChange={next => {
			clearTimeout(closeTimer.current)
			if (next) openedByHover.current = false
			setOpen(next)
		}}>
			<PopoverTrigger asChild>
				<button
					type='button'
					aria-label={ariaLabel}
					className={className}
					onPointerEnter={event => {
						if (event.pointerType !== 'mouse') return
						clearTimeout(closeTimer.current)
						if (!open) {
							openedByHover.current = true
							setOpen(true)
						}
					}}
					onPointerLeave={closeOnLeave}
					onClick={event => {
						if (!open || !openedByHover.current) return
						event.preventDefault()
						clearTimeout(closeTimer.current)
						openedByHover.current = false
					}}
				>
					{label}
				</button>
			</PopoverTrigger>
			<PopoverContent
				aria-label={title}
				side='top'
				sideOffset={8}
				className={cn('w-80 p-2', sourcePreviewClass)}
				onPointerEnter={() => clearTimeout(closeTimer.current)}
				onPointerLeave={closeOnLeave}
				onOpenAutoFocus={event => { if (openedByHover.current) event.preventDefault() }}
				onCloseAutoFocus={event => { if (openedByHover.current) event.preventDefault() }}
			>
				<div className='mb-1.5 border-b border-neutral-100 px-2 pb-1.5 text-[11px] font-medium text-neutral-400'>
					{title}
				</div>
				<div className={cn('source-scroll max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3rem))] space-y-1.5 pr-0.5', listClassName)}>
					{children}
				</div>
			</PopoverContent>
		</Popover>
	)
}

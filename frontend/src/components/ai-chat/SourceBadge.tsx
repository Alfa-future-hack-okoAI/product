import { useEffect, useRef, useState } from 'react'
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@/components/ui/hover-card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { AiSourceCitation } from '@/types/ai'

const previewClass = 'max-w-[calc(100vw-2rem)] rounded-2xl bg-white border-neutral-200/90 shadow-xl text-[#222224]'

const isCompanySource = (source: AiSourceCitation) =>
	source.id.startsWith('company:') || source.id.startsWith('user:') || /^C\d+$/i.test(source.label)

const getSourceTitle = (source: AiSourceCitation) => {
	const title = source.title || source.sourceName || source.label
	if (!isCompanySource(source)) return title

	const companyName = /^Профиль компании\s+(.+)$/i.exec(title.trim())?.[1]
	return companyName?.replace(/\s+—\s+(?:Account-Service|данные организаторов \(CSV\)|со слов пользователя)$/i, '') ?? title
}

const sourceLink = (url: string) => ({
	href: url,
	target: '_blank',
	rel: 'noopener noreferrer',
})

const SourcePreview = ({ source }: { source: AiSourceCitation }) => {
	const tag = isCompanySource(source) ? 'Профиль компании' : source.sourceName ??
		(source.isBankAnalytics ? 'ЦМИ Альфа-Банк' : 'Источник СМИ')
	const style = cn(
		'block rounded-xl p-2 text-left no-underline transition-colors',
		source.url && 'hover:bg-[#F2F3F5]/70',
		source.isBankAnalytics && 'border border-[#EF3124]/25 bg-[#FFF9F9]',
	)
	const content = (
		<>
			<div className='mb-1 flex flex-wrap items-center justify-between gap-2'>
				<span className={cn(
					'rounded-full px-2 text-[10px] font-semibold leading-relaxed',
					source.isBankAnalytics ? 'bg-[#FFE8E6] text-[#EF3124]' : 'bg-[#F2F3F5] text-neutral-600',
				)}>
					{tag}
				</span>
				{source.publishedAt && <span className='text-[10px] text-neutral-400'>{source.publishedAt}</span>}
			</div>
			<div className='mb-1 text-xs font-semibold text-[#222224] leading-snug line-clamp-3'>
				{getSourceTitle(source)}
			</div>
			{source.quote && (
				<div className='text-[11px] text-neutral-600 leading-snug line-clamp-4'>«{source.quote}»</div>
			)}
		</>
	)
	return source.url ? <a {...sourceLink(source.url)} className={style}>{content}</a> : <div className={style}>{content}</div>
}

export const SourceBadge = ({ source }: { source: AiSourceCitation }) => {
	const title = getSourceTitle(source)
	const label = title === source.label ? title : `${source.label}: ${title}`
	const badgeClass = cn(
		'citation-pill max-w-[170px] min-w-0',
		source.isBankAnalytics && 'border border-[#EF3124]/20 bg-[#FFF5F4]',
	)
	const badgeText = <span className='truncate'>{title}</span>
	if (!source.url) {
		return (
			<Popover>
				<PopoverTrigger asChild>
					<button type='button' aria-label={label} className={badgeClass}>{badgeText}</button>
				</PopoverTrigger>
				<PopoverContent aria-label={title} side='top' sideOffset={8} className={cn('w-72 p-1.5', previewClass)}>
					<SourcePreview source={source} />
				</PopoverContent>
			</Popover>
		)
	}

	return (
		<HoverCard openDelay={100} closeDelay={100}>
			<HoverCardTrigger asChild>
				<a {...sourceLink(source.url)} aria-label={label} className={badgeClass}>
					{badgeText}
				</a>
			</HoverCardTrigger>
			<HoverCardContent side='top' sideOffset={8} className={cn('w-72 p-1.5', previewClass)}>
				<SourcePreview source={source} />
			</HoverCardContent>
		</HoverCard>
	)
}

const SourceListBadge = ({ sources, label, title, className }: {
	sources: AiSourceCitation[]
	label: string
	title: string
	className?: string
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
					aria-label={title}
					className={cn('citation-pill shrink-0', className)}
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
				className={cn('w-80 p-2', previewClass)}
				onPointerEnter={() => clearTimeout(closeTimer.current)}
				onPointerLeave={closeOnLeave}
				onOpenAutoFocus={event => { if (openedByHover.current) event.preventDefault() }}
				onCloseAutoFocus={event => { if (openedByHover.current) event.preventDefault() }}
			>
				<div className='mb-1.5 border-b border-neutral-100 px-2 pb-1.5 text-[11px] font-medium text-neutral-500'>
					{title}
				</div>
				<div className='source-scroll max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3rem))] space-y-1.5'>
					{sources.map(source => <SourcePreview key={source.id} source={source} />)}
				</div>
			</PopoverContent>
		</Popover>
	)
}

export const SourceCountBadge = ({ sources }: { sources: AiSourceCitation[] }) => {
	const unique = [...new Map(sources.map(source => [source.id, source])).values()]
	if (!unique.length) return null
	return (
		<SourceListBadge
			sources={unique}
			label={`${unique.length} ист.`}
			title={`Источники (${unique.length})`}
			className='bg-neutral-200'
		/>
	)
}

export const SourceBadgeGroup = ({ sources }: { sources: AiSourceCitation[] }) => {
	const [first, ...remaining] = new Map(sources.map(source => [source.id, source])).values()
	if (!first) return null
	return (
		<span className='mx-0.5 inline-flex max-w-full items-center gap-1 align-baseline'>
			<SourceBadge source={first} />
			{remaining.length > 0 && <SourceListBadge
				sources={remaining}
				label={`+${remaining.length}`}
				title={`Ещё источники (${remaining.length})`}
				className={remaining.some(source => source.isBankAnalytics) ? 'border border-[#EF3124]/35' : undefined}
			/>}
		</span>
	)
}

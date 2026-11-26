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

export const SourceBadgeGroup = ({ sources }: { sources: AiSourceCitation[] }) => {
	const [first, ...remaining] = new Map(sources.map(source => [source.id, source])).values()
	if (!first) return null
	return (
		<span className='mx-0.5 inline-flex max-w-full items-center gap-1 align-baseline'>
			<SourceBadge source={first} />
			{remaining.length > 0 && (
				<Popover>
					<PopoverTrigger asChild>
						<button
							type='button'
							aria-label={`Ещё источники (${remaining.length})`}
							className={cn('citation-pill shrink-0', remaining.some(source => source.isBankAnalytics) &&
								'border border-[#EF3124]/35')}
						>
							+{remaining.length}
						</button>
					</PopoverTrigger>
					<PopoverContent aria-label='Ещё источники' side='top' sideOffset={8} className={cn('w-80 p-2', previewClass)}>
						<div className='mb-1.5 border-b border-neutral-100 px-2 pb-1.5 text-[11px] font-medium text-neutral-500'>
							Ещё источники ({remaining.length})
						</div>
						<div className='source-scroll max-h-[min(18rem,calc(var(--radix-popover-content-available-height)-3rem))] space-y-1.5'>
							{remaining.map(source => <SourcePreview key={source.id} source={source} />)}
						</div>
					</PopoverContent>
				</Popover>
			)}
		</span>
	)
}

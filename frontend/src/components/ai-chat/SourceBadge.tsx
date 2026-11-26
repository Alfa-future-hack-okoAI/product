import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@/components/ui/hover-card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { safeExternalUrl } from '@/lib/externalUrl'
import { SourceListPopover } from '@/components/ui/source-list-popover'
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
	const companySource = isCompanySource(source)
	const href = companySource ? null : safeExternalUrl(source.url)
	const tag = companySource ? 'Профиль компании' : source.sourceName ??
		(source.isBankAnalytics ? 'ЦМИ Альфа-Банк' : 'Источник СМИ')
	const style = cn(
		'block rounded-xl p-2 text-left no-underline transition-colors',
		href && 'hover:bg-[#F2F3F5]/70',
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
				{source.publishedAt && !companySource && <span className='shrink-0 text-[10px] text-neutral-400'>{source.publishedAt}</span>}
			</div>
			<div className='mb-1 text-xs font-semibold text-[#222224] leading-snug line-clamp-3'>
				{getSourceTitle(source)}
			</div>
			{source.quote && (
				<div className='text-[11px] text-neutral-600 leading-snug line-clamp-4'>«{source.quote}»</div>
			)}
		</>
	)
	return href ? <a {...sourceLink(href)} className={style}>{content}</a> : <div className={style}>{content}</div>
}

export const SourceBadge = ({ source }: { source: AiSourceCitation }) => {
	const title = getSourceTitle(source).trim()
	const characters = Array.from(title)
	const shortTitle = characters.length > 18 ? `${characters.slice(0, 18).join('').trimEnd()}...` : title
	const href = safeExternalUrl(source.url)
	const label = title === source.label ? title : `${source.label}: ${title}`
	const badgeClass = cn(
		'citation-pill max-w-[170px] min-w-0',
		source.isBankAnalytics && 'border border-[#EF3124]/20 bg-[#FFF5F4]',
	)
	const badgeText = <span className='truncate'>{shortTitle}</span>
	if (!href) {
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
				<a {...sourceLink(href)} aria-label={label} className={badgeClass}>
					{badgeText}
				</a>
			</HoverCardTrigger>
			<HoverCardContent side='top' sideOffset={8} className={cn('w-72 p-1.5', previewClass)}>
				<SourcePreview source={source} />
			</HoverCardContent>
		</HoverCard>
	)
}

const SourceListBadge = ({ sources, label, title, ariaLabel, className }: {
	sources: AiSourceCitation[]
	label: string
	title: string
	ariaLabel?: string
	className?: string
}) => (
	<SourceListPopover label={label} title={title} ariaLabel={ariaLabel} className={cn('citation-pill shrink-0', className)}>
		{sources.map(source => <SourcePreview key={source.id} source={source} />)}
	</SourceListPopover>
)

export const SourceCountBadge = ({ sources }: { sources: AiSourceCitation[] }) => {
	const unique = [...new Map(sources.map(source => [source.id, source])).values()]
	if (!unique.length) return null
	return (
		<SourceListBadge
			sources={unique}
			label={`${unique.length} ист.`}
			title={`Источники (${unique.length})`}
			ariaLabel={`Показать источники: ${unique.length}`}
			className='justify-center bg-neutral-200 cursor-help'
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

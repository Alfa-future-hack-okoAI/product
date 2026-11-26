import { SourceListPopover } from '@/components/ui/source-list-popover'
import { safeExternalUrl } from '@/lib/externalUrl'
import { formatDateTime } from '@/lib/format'
import type { SameEventItem } from '@/types/news'

const sourceCountLabel = (count: number) => {
	const mod100 = count % 100
	const mod10 = count % 10
	const noun = mod100 >= 11 && mod100 <= 14
		? 'источников'
		: mod10 === 1
			? 'источник'
			: mod10 >= 2 && mod10 <= 4
				? 'источника'
				: 'источников'
	return `${count} ${noun}`
}

export function RelatedSourcesBadge({ items }: { items?: SameEventItem[] }) {
	if (!items?.length) return null
	return (
		<SourceListPopover
			label={sourceCountLabel(items.length)}
			title={`Другие публикации об этом событии (${items.length})`}
			className='badge-base border-none bg-[#EFEFEF] text-xs text-[#6C6C6C] cursor-help'
			listClassName='space-y-1'
		>
			{items.map(item => {
				const href = safeExternalUrl(item.url)
				const content = (
					<>
						<div className='line-clamp-3 text-xs font-semibold leading-snug'>
							{item.title || item.source || item.id}
						</div>
						<div className='mt-1 flex justify-between gap-2 text-[10px] text-neutral-400'>
							<span className='truncate'>{item.source}</span>
							{item.publishedAt && <span className='shrink-0'>{formatDateTime(item.publishedAt)}</span>}
						</div>
					</>
				)
				const className = 'block rounded-xl p-2 text-left no-underline transition-colors hover:bg-[#F2F3F5]/70'
				return href ? (
					<a key={item.id} href={href} target='_blank' rel='noopener noreferrer'
						className={className}>
						{content}
					</a>
				) : (
					<div key={item.id} className={className}>{content}</div>
				)
			})}
		</SourceListPopover>
	)
}

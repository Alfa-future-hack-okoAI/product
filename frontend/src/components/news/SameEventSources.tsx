import { formatDateTime } from '@/lib/format'
import { safeExternalUrl } from '@/lib/externalUrl'
import type { SameEventItem } from '@/types/news'

export function SameEventSources({ sources }: { sources?: SameEventItem[] }) {
	if (!sources?.length) return null
	return (
		<details className='min-w-0 text-xs text-neutral-500'>
			<summary className='cursor-pointer list-none [&::-webkit-details-marker]:hidden'>
				ещё {sources.length} публ. о том же событии
			</summary>
			<ul className='mt-2 space-y-1.5'>
				{sources.map(source => {
					const href = safeExternalUrl(source.url)
					return (
						<li key={source.id}>
							{href ? (
								<a href={href} target='_blank' rel='noopener noreferrer' className='hover:underline'>
									{source.title}
								</a>
							) : source.title}
							<span className='block text-neutral-500'>
								{[source.source, formatDateTime(source.publishedAt)].filter(Boolean).join(' · ')}
							</span>
						</li>
					)
				})}
			</ul>
		</details>
	)
}

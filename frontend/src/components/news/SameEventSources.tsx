import { formatDateTime } from '@/lib/format'
import type { SameEventItem } from '@/types/news'

export function SameEventSources({ sources }: { sources?: SameEventItem[] }) {
	if (!sources?.length) return null
	return (
		<details className='mt-2 text-xs text-neutral-600'>
			<summary className='cursor-pointer'>Другие публикации об этом событии ({sources.length})</summary>
			<ul className='mt-2 space-y-1.5 pl-4 list-disc'>
				{sources.map(source => (
					<li key={source.id}>
						{source.url && /^https?:\/\//i.test(source.url) ? (
							<a href={source.url} target='_blank' rel='noopener noreferrer' className='hover:underline'>
								{source.title}
							</a>
						) : source.title}
						<span className='block text-neutral-500'>
							{[source.source, formatDateTime(source.publishedAt)].filter(Boolean).join(' · ')}
						</span>
					</li>
				))}
			</ul>
		</details>
	)
}

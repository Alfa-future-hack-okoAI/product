import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from '@/components/ui/hover-card'
import type { AiSourceCitation } from '@/types/ai'

interface SourceBadgeProps {
	source: AiSourceCitation
}

export const SourceBadge = ({ source }: SourceBadgeProps) => {
	// у новости — ссылка на статью; у отчёта банка ссылки нет: метка открывает только превью с цитатой
	const link = source.url
		? { href: source.url, target: '_blank', rel: 'noopener noreferrer' }
		: { role: 'button', tabIndex: 0 }
	return (
		<HoverCard openDelay={100} closeDelay={100}>
			<HoverCardTrigger asChild>
				{/* Оставляем <a>, так как это ссылка на источник, но оборачиваем в триггер */}
				<a {...link} className='citation-pill inline-block'>
					{source.label}
				</a>
			</HoverCardTrigger>

			<HoverCardContent
				side='top'
				sideOffset={8}
				className='w-72 p-2 rounded-2xl bg-white border border-neutral-200/90 shadow-xl text-[#222224] animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95'
			>
				<a {...link} className='block text-left no-underline select-none'>
					{/* Шапка превью: бейдж источника + дата */}
					<div className='flex items-center justify-between gap-2 mb-1.5'>
						<span
							className={
								source.isBankAnalytics
									? 'px-2 rounded-full bg-[#FFE8E6] text-[#EF3124] text-[10px] font-semibold leading-relaxed'
									: 'px-2 rounded-full bg-[#F2F3F5] text-neutral-600 text-[10px] font-semibold leading-relaxed'
							}
						>
							{source.sourceName ??
								(source.isBankAnalytics ? 'ЦМИ Альфа-Банк' : 'Источник СМИ')}
						</span>
						{source.publishedAt && (
							<span className='text-[10px] text-neutral-400'>
								{source.publishedAt}
							</span>
						)}
					</div>

					{/* Заголовок новости */}
					<div className='text-xs font-semibold text-[#222224] leading-snug mb-2 line-clamp-3'>
						{source.title}
					</div>

					{/* Дословная цитата, на которую опирается утверждение */}
					{source.quote && (
						<div className='text-[11px] text-neutral-600 leading-snug mb-1 line-clamp-6'>
							«{source.quote}»
						</div>
					)}

					{/* Ссылка-переход */}
					{/* 					<div className='inline-flex items-center gap-1 text-[11px] font-medium text-[#EF3124] hover:underline'>
						<span>Перейти к источнику</span>
						<ArrowUpRight className='w-3 h-3' />
					</div> */}
				</a>
			</HoverCardContent>
		</HoverCard>
	)
}

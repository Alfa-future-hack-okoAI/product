import { Skeleton } from '@/components/ui/skeleton'

export const ProfileSkeleton = () => {
	return (
		<div className='w-full space-y-6'>
			{/* 1. Шапка: Пользователь + Компания */}
			<div className='grid grid-cols-1 md:grid-cols-12 gap-4'>
				{/* Левая карточка (Пользователь) */}
				<div className='md:col-span-5 bg-white rounded-3xl p-6 border border-neutral-100 flex flex-col justify-between min-h-[168px]'>
					<div className='flex items-start justify-between'>
						<div className='space-y-2.5 w-full'>
							<Skeleton className='h-6 w-48 bg-neutral-200/80' />
							<Skeleton className='h-4 w-32' />
							<Skeleton className='h-3.5 w-24' />
						</div>
						<Skeleton className='w-7 h-7 rounded-lg shrink-0' />
					</div>

					<div className='mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between'>
						<Skeleton className='h-3.5 w-20' />
						<Skeleton className='h-4 w-36 bg-neutral-200/70' />
					</div>
				</div>

				{/* Правая карточка (Активная компания) */}
				<div className='md:col-span-7 bg-white rounded-3xl p-6 border border-neutral-100 flex flex-col justify-between min-h-[168px]'>
					<div className='flex items-start justify-between gap-4'>
						<div className='space-y-2.5 flex-1'>
							<Skeleton className='h-4 w-28' />
							<Skeleton className='h-7 w-64 bg-neutral-200/80' />
							<Skeleton className='h-3.5 w-44' />
						</div>

						<div className='flex items-center gap-2'>
							<Skeleton className='h-9 w-40 rounded-xl' />
							<Skeleton className='h-9 w-9 rounded-xl' />
						</div>
					</div>

					<div className='mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between'>
						<Skeleton className='h-4 w-52' />
						<Skeleton className='h-8 w-32 bg-neutral-200/60 rounded-xl' />
					</div>
				</div>
			</div>

			{/* 2. Блок ключевых показателей (MetricsGrid) */}
			<div className='bg-white rounded-3xl p-6 border border-neutral-100 space-y-6'>
				<div className='flex items-center justify-between'>
					<div className='space-y-2'>
						<Skeleton className='h-6 w-56 bg-neutral-200/80' />
						<Skeleton className='h-3.5 w-72' />
					</div>
					<Skeleton className='h-9 w-36 rounded-xl' />
				</div>

				{/* Сетка метрик (6 карточек) */}
				<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
					{Array.from({ length: 6 }).map((_, idx) => (
						<div
							key={idx}
							className='p-4 rounded-2xl bg-[#F5F5F7]/70 border border-neutral-100 space-y-3'
						>
							<div className='flex items-center justify-between'>
								<Skeleton className='h-3.5 w-28 bg-neutral-200/70' />
								<Skeleton className='w-5 h-5 rounded-md' />
							</div>
							<Skeleton className='h-6 w-40 bg-neutral-200' />
						</div>
					))}
				</div>

				{/* Нижние блоки (ОКВЭД / Уязвимости) */}
				<div className='grid grid-cols-1 md:grid-cols-2 gap-4 pt-2'>
					<div className='p-4 rounded-2xl bg-[#F5F5F7]/70 space-y-2.5'>
						<Skeleton className='h-3.5 w-32 bg-neutral-200/70' />
						<div className='flex flex-wrap gap-2'>
							<Skeleton className='h-6 w-48 bg-neutral-200' />
							<Skeleton className='h-6 w-32 bg-neutral-200/60' />
						</div>
					</div>

					<div className='p-4 rounded-2xl bg-[#F5F5F7]/70 space-y-2.5'>
						<Skeleton className='h-3.5 w-36 bg-neutral-200/70' />
						<Skeleton className='h-6 w-56 bg-neutral-200' />
					</div>
				</div>

				<div className='pt-2 flex justify-center'>
					<Skeleton className='h-9 w-52 rounded-xl' />
				</div>
			</div>
		</div>
	)
}

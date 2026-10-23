export const NewsFeedSkeleton = ({ count = 5 }: { count?: number }) => {
	return (
		<div className='flex flex-col gap-3'>
			{Array.from({ length: count }).map((_, idx) => (
				<div key={idx} className='news-feed-card animate-pulse'>
					{/* Превью */}
					<div className='w-full sm:w-[150px] h-[88px] rounded-xl bg-neutral-200/80 shrink-0' />

					{/* Контентная часть */}
					<div className='flex-1 flex flex-col justify-between py-0.5'>
						<div className='space-y-2'>
							<div className='h-4 bg-neutral-200/80 rounded-md w-4/5' />
							<div className='h-4 bg-neutral-200/80 rounded-md w-1/2' />
						</div>

						<div className='flex items-center gap-2 mt-4'>
							<div className='w-4 h-4 rounded-full bg-neutral-200/80' />
							<div className='h-3 bg-neutral-200/80 rounded-md w-20' />
							<div className='h-3 bg-neutral-200/80 rounded-md w-24' />
							<div className='h-5 bg-neutral-200/80 rounded-full w-20' />
							<div className='w-5 h-5 rounded-full bg-neutral-200/80' />
						</div>
					</div>

					{/* Правая колонка */}
					<div className='flex sm:flex-col items-center justify-between shrink-0'>
						<div className='w-5 h-4 bg-neutral-200/80 rounded' />
						<div className='w-9 h-5 bg-neutral-200/80 rounded-full' />
					</div>
				</div>
			))}
		</div>
	)
}

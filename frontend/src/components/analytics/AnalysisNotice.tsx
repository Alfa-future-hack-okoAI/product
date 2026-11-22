export function AnalysisNotice({ message, error, onRetry }: {
	message?: string
	error?: string
	onRetry?: () => void
}) {
	if (!message && !error) return null
	return <div role={error ? 'alert' : 'status'} className='rounded-2xl border border-neutral-200 bg-white p-4 my-3 text-sm'>
		<p className={error ? 'text-red-700' : 'text-neutral-600'}>{error || message}</p>
		{error && onRetry && <button type='button' onClick={onRetry} className='mt-3 font-medium underline'>Повторить попытку</button>}
	</div>
}

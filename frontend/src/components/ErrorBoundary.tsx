import { Component, type ReactNode } from 'react'

// Ошибка отрисовки не гасит всю страницу: видно, что сломалось, и можно перезагрузить
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
	state = { error: null as Error | null }

	static getDerivedStateFromError(error: Error) {
		return { error }
	}

	componentDidCatch(error: Error) {
		console.error('[oko] ошибка отрисовки', error)
	}

	render() {
		if (!this.state.error) return this.props.children
		return (
			<div role='alert' className='rounded-2xl border border-neutral-100 bg-white p-6 text-[#222224]'>
				<p className='font-semibold'>Не удалось показать страницу</p>
				<p className='mt-1 text-sm text-neutral-500'>{this.state.error.message}</p>
				<button type='button' onClick={() => window.location.reload()} className='mt-3 citation-pill cursor-pointer'>
					Перезагрузить
				</button>
			</div>
		)
	}
}

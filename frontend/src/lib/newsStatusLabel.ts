import type { ImpactStatus } from '@/types/news'

export function newsStatusLabel(status: ImpactStatus, label?: string | null, level?: string): string | undefined {
	const text = label?.trim()
	if (status !== 'high_risk') return text || undefined
	if ((level === 'low' || level === 'medium') && text?.toLowerCase() === 'высокий риск') return 'Риск'
	return text || (level === 'high' ? 'Высокий риск' : 'Риск')
}

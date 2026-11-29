import { createRoot } from 'react-dom/client'
import { AlfaDashboard } from './AlfaDashboard'

const root = document.getElementById('alfa-dashboard')
if (root) createRoot(root).render(<AlfaDashboard />)

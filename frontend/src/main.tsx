import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { DashboardContext, fetchDashboard, type DashboardData } from './api'
import './index.css'

function Root() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchDashboard(controller.signal)
      .then(setData)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'Could not load dashboard data.')
        }
      })
    return () => controller.abort()
  }, [attempt])

  if (error) {
    return (
      <main className="mx-auto max-w-2xl p-8" role="alert">
        <h1 className="font-display text-2xl font-bold">Dashboard data unavailable</h1>
        <p className="mt-3 text-muted">{error}</p>
        <p className="mt-2 text-sm text-muted">Check that the FastAPI server is running and processed datasets are present.</p>
        <button className="mt-5 min-h-11 rounded-lg bg-signal px-4 font-bold text-white" onClick={() => { setData(null); setError(null); setAttempt(value => value + 1) }}>
          Retry
        </button>
      </main>
    )
  }

  if (!data) return <main className="p-8" role="status">Loading Chakravyu data…</main>
  return <DashboardContext.Provider value={data}><App /></DashboardContext.Provider>
}

createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>)

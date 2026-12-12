import { createContext, useContext } from 'react'

export type Storm = {
  name: string
  year: number
  basin: string
  wind: number
  pressure: number
  speed: number
  hours: number
  landfall: string
  points: [number, number, number, number][]
}

export type Asset = [string, string, string, string, number, number, number, string]

export type DashboardData = {
  storms: Storm[]
  rain: {
    name: string
    mean: number
    max: number
    p95: number
    daily: [string, number, number, number][]
  }[]
  boundaries: { name: string; rings: [number, number][][] }[]
  assets: Asset[]
  edges: number
  rainCount: number
  simulatorNodes: { id: string; label: string }[]
}

export type CascadeScenario = {
  summary_metrics: {
    total_affected: number
    direct_impacts: number
    indirect_impacts: number
    initial_failures: number
    max_cascade_depth: number
  }
  stage_breakdown: { stage: number; count: number }[]
  impact_paths: {
    id: string
    name: string
    category: string
    district: string
    stage: number
    path: string[]
  }[]
}

export type CascadeComparison = {
  scenario_a: CascadeScenario
  scenario_b: CascadeScenario
  comparison_metrics: {
    metric: string
    scenario_a: number
    scenario_b: number
    delta_b_minus_a: number
  }[]
  sector_impacts: {
    sector: string
    scenario_a_direct: number
    scenario_a_indirect: number
    scenario_b_direct: number
    scenario_b_indirect: number
    direct_delta_b_minus_a: number
    indirect_delta_b_minus_a: number
  }[]
}

export const DashboardContext = createContext<DashboardData | null>(null)

export function useDashboardData(): DashboardData {
  const data = useContext(DashboardContext)
  if (!data) throw new Error('Dashboard data is not available.')
  return data
}

async function readJson<T>(response: Response): Promise<T> {
  const body: unknown = await response.json()
  if (!response.ok) {
    const detail =
      typeof body === 'object' && body !== null && 'detail' in body
        ? String(body.detail)
        : `Request failed (${response.status})`
    throw new Error(detail)
  }
  return body as T
}

export async function fetchDashboard(signal?: AbortSignal): Promise<DashboardData> {
  return readJson<DashboardData>(await fetch('/api/dashboard', { signal }))
}

export async function simulateCascade(
  input: {
    scenario_a_seeds: string[]
    scenario_b_seeds: string[]
    max_stages: number
    min_weight: number
  },
): Promise<CascadeComparison> {
  return readJson<CascadeComparison>(
    await fetch('/api/cascade/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

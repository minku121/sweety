import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  SLOT_LABELS,
  formatReadingDate,
  type Reading,
  type ReadingSlot,
} from '../types/reading'

const SLOT_ORDER: Record<ReadingSlot, number> = {
  MORNING_FASTING: 1,
  AFTER_BREAKFAST: 2,
  AFTER_LUNCH: 3,
  AFTER_DINNER: 4,
}

type ChartMode = 'daily-avg' | 'all'

interface MonthlyChartProps {
  token: string
  from: string
  to: string
  onUnauthorized: () => void
}

interface ChartPoint {
  key: string
  label: string
  dateLabel: string
  value: number
  subtitle: string
}

function shortDayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  })
}

export default function MonthlyChart({
  token,
  from,
  to,
  onUnauthorized,
}: MonthlyChartProps) {
  const [mode, setMode] = useState<ChartMode>('daily-avg')
  const [readings, setReadings] = useState<Reading[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams({ from, to })
        const res = await fetch(`/api/readings?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })

        if (res.status === 401) {
          if (!cancelled) onUnauthorized()
          return
        }

        const data = await res.json().catch(() => null)
        if (!res.ok) {
          if (!cancelled) {
            setReadings([])
            setError(data?.message || 'Could not load chart data.')
          }
          return
        }

        if (!cancelled) {
          setReadings(Array.isArray(data?.readings) ? data.readings : [])
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (!cancelled) {
          setError('Could not load chart data.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    load()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [token, from, to, onUnauthorized])

  const chartData = useMemo<ChartPoint[]>(() => {
    const chronological = [...readings].sort((a, b) => {
      const dateDiff = a.reading_date.localeCompare(b.reading_date)
      if (dateDiff !== 0) return dateDiff
      return SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]
    })

    if (mode === 'all') {
      return chronological.map((r) => ({
        key: r.id,
        label: shortDayLabel(r.reading_date),
        dateLabel: formatReadingDate(r.reading_date),
        value: r.value,
        subtitle: SLOT_LABELS[r.slot],
      }))
    }

    const byDate = new Map<string, number[]>()
    for (const r of chronological) {
      const list = byDate.get(r.reading_date) ?? []
      list.push(r.value)
      byDate.set(r.reading_date, list)
    }

    return Array.from(byDate.entries()).map(([date, values]) => {
      const sum = values.reduce((acc, v) => acc + v, 0)
      const avg = Math.round((sum / values.length) * 10) / 10
      return {
        key: date,
        label: shortDayLabel(date),
        dateLabel: formatReadingDate(date),
        value: avg,
        subtitle: `${values.length} reading${values.length === 1 ? '' : 's'} · Daily avg`,
      }
    })
  }, [readings, mode])

  const yDomain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [40, 220]
    const values = chartData.map((p) => p.value)
    const min = Math.min(...values, 70)
    const max = Math.max(...values, 180)
    return [Math.max(0, Math.floor((min - 15) / 10) * 10), Math.ceil((max + 15) / 10) * 10]
  }, [chartData])

  return (
    <div className="bg-white border border-neutral-200 rounded-md p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900">
            Readings trend
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Dashed lines mark 70 and 180 mg/dl
          </p>
        </div>

        <div className="inline-flex self-start sm:self-auto items-center p-0.5 rounded-md bg-neutral-100 border border-neutral-200 text-xs">
          <button
            type="button"
            onClick={() => setMode('daily-avg')}
            className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
              mode === 'daily-avg'
                ? 'bg-white text-neutral-900 font-medium shadow-[0_1px_1px_rgba(0,0,0,0.05)]'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Daily avg
          </button>
          <button
            type="button"
            onClick={() => setMode('all')}
            className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
              mode === 'all'
                ? 'bg-white text-neutral-900 font-medium shadow-[0_1px_1px_rgba(0,0,0,0.05)]'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            All readings
          </button>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-red-700 py-8 text-center">{error}</p>
      ) : loading ? (
        <p className="text-sm text-neutral-500 py-12 text-center">
          Loading chart...
        </p>
      ) : chartData.length === 0 ? (
        <p className="text-sm text-neutral-500 py-12 text-center">
          No readings to plot for this period.
        </p>
      ) : (
        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
            >
              <CartesianGrid
                stroke="#e5e5e5"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#737373' }}
                tickLine={false}
                axisLine={{ stroke: '#e5e5e5' }}
                minTickGap={20}
              />
              <YAxis
                domain={yDomain}
                tick={{ fontSize: 12, fill: '#737373' }}
                tickLine={false}
                axisLine={false}
              />
              <ReferenceLine
                y={70}
                stroke="#dc2626"
                strokeOpacity={0.45}
                strokeDasharray="4 4"
              />
              <ReferenceLine
                y={180}
                stroke="#d97706"
                strokeOpacity={0.55}
                strokeDasharray="4 4"
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null
                  const point = payload[0].payload as ChartPoint
                  return (
                    <div className="bg-white border border-neutral-200 rounded px-3 py-2 text-xs shadow-sm">
                      <p className="font-medium text-neutral-900">
                        {point.dateLabel}
                      </p>
                      <p className="text-neutral-500 mt-0.5">{point.subtitle}</p>
                      <p className="text-neutral-900 font-semibold mt-1 tabular-nums">
                        {point.value} mg/dl
                      </p>
                    </div>
                  )
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#1c1c1a"
                strokeWidth={2}
                dot={{ r: 3, fill: '#1c1c1a', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#1c1c1a', stroke: '#ffffff', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

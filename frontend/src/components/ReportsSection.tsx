import { useEffect, useState } from 'react'
import {
  SLOT_LABELS,
  getTodayString,
  type ReadingSlot,
} from '../types/reading'
import MonthlyChart from './MonthlyChart'

type ReportType = 'daily' | 'mtd' | 'monthly'

interface DailyReadingItem {
  id: string
  reading_date: string
  slot: ReadingSlot
  value: number
}

interface ReportResponse {
  report: 'daily' | 'month-to-date' | 'monthly'
  from: string
  to: string
  count: number
  highest: number | null
  lowest: number | null
  average: number | null
  message?: string
  readings?: DailyReadingItem[]
}

interface ReportsSectionProps {
  token: string
  onUnauthorized: () => void
}

const REPORT_TABS: { id: ReportType; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'mtd', label: 'Month-to-date' },
  { id: 'monthly', label: 'Monthly' },
]

function parseDateParts(dateStr: string) {
  const [year, month, day] = dateStr.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function formatDateRange(from: string, to: string): string {
  const start = parseDateParts(from)
  const end = parseDateParts(to)

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return from === to ? from : `${from} – ${to}`
  }

  const full = new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  if (from === to) {
    return full.format(start)
  }

  const sameYear = start.getFullYear() === end.getFullYear()
  if (sameYear) {
    const dayMonth = new Intl.DateTimeFormat(undefined, {
      day: 'numeric',
      month: 'short',
    })
    return `${dayMonth.format(start)} – ${full.format(end)}`
  }

  return `${full.format(start)} – ${full.format(end)}`
}

export default function ReportsSection({
  token,
  onUnauthorized,
}: ReportsSectionProps) {
  const today = getTodayString()
  const [reportType, setReportType] = useState<ReportType>('daily')
  const [selectedDate, setSelectedDate] = useState(today)
  const [report, setReport] = useState<ReportResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    async function loadReport() {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams({ date: selectedDate })
        const res = await fetch(`/api/reports/${reportType}?${params}`, {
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
            setReport(null)
            setError(data?.message || 'Could not load report.')
          }
          return
        }

        if (!cancelled) {
          setReport(data)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (!cancelled) {
          setError('Could not connect to the server.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadReport()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [token, reportType, selectedDate, onUnauthorized])

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {REPORT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReportType(tab.id)}
              className={`px-3 py-1.5 text-sm rounded border cursor-pointer transition-colors ${reportType === tab.id
                ? 'bg-neutral-900 text-white border-neutral-900'
                : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="report-date"
            className="text-xs text-neutral-600 whitespace-nowrap"
          >
            Selected date
          </label>
          <input
            id="report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-9 px-2.5 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-3 py-2 text-sm rounded border border-red-200 bg-red-50 text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-neutral-200 rounded-md px-5 py-8">
          <p className="text-sm text-neutral-500">Loading report...</p>
        </div>
      ) : report ? (
        <div className="space-y-5">
          <p className="text-sm text-neutral-600">
            Date range:{' '}
            <span className="font-medium text-neutral-900">
              {formatDateRange(report.from, report.to)}
            </span>
          </p>

          {report.count === 0 ? (
            <div className="bg-white border border-neutral-200 rounded-md px-5 py-8 text-center">
              <p className="text-sm font-medium text-neutral-900">
                {report.message || 'No readings found for this period.'}
              </p>
              <p className="text-sm text-neutral-500 mt-1">
                Try choosing a different date or add a reading first.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border border-neutral-200 rounded-md p-4">
                  <p className="text-xs text-neutral-500">Highest</p>
                  <p className="mt-1 text-xl font-semibold text-neutral-900 tabular-nums">
                    {report.highest}{' '}
                    <span className="text-xs font-normal text-neutral-500">
                      mg/dl
                    </span>
                  </p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-md p-4">
                  <p className="text-xs text-neutral-500">Lowest</p>
                  <p className="mt-1 text-xl font-semibold text-neutral-900 tabular-nums">
                    {report.lowest}{' '}
                    <span className="text-xs font-normal text-neutral-500">
                      mg/dl
                    </span>
                  </p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-md p-4">
                  <p className="text-xs text-neutral-500">Average</p>
                  <p className="mt-1 text-xl font-semibold text-neutral-900 tabular-nums">
                    {report.average !== null ? report.average.toFixed(1) : '—'}{' '}
                    <span className="text-xs font-normal text-neutral-500">
                      mg/dl
                    </span>
                  </p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-md p-4">
                  <p className="text-xs text-neutral-500">Readings</p>
                  <p className="mt-1 text-xl font-semibold text-neutral-900 tabular-nums">
                    {report.count}
                  </p>
                </div>
              </div>

              {(reportType === 'mtd' || reportType === 'monthly') && (
                <MonthlyChart
                  token={token}
                  from={report.from}
                  to={report.to}
                  onUnauthorized={onUnauthorized}
                />
              )}

              {reportType === 'daily' && report.readings && (
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900 mb-2">
                    Readings for this date
                  </h3>
                  <div className="bg-white border border-neutral-200 rounded-md overflow-hidden">
                    <ul className="divide-y divide-neutral-200">
                      {report.readings.map((item) => (
                        <li
                          key={item.id}
                          className="px-4 py-3 flex items-center justify-between gap-4"
                        >
                          <span className="text-sm text-neutral-900">
                            {SLOT_LABELS[item.slot]}
                          </span>
                          <span className="text-sm font-semibold text-neutral-900 tabular-nums">
                            {item.value}{' '}
                            <span className="font-normal text-neutral-500">
                              mg/dl
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

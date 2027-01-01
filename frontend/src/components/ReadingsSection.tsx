import { useEffect, useState } from 'react'
import { getTodayString, type Reading } from '../types/reading'
import ReadingForm from './ReadingForm'
import ReadingRow from './ReadingRow'

type FilterMode = 'recent' | 'all' | 'today' | 'date' | 'range'

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

interface ReadingsSectionProps {
  token: string
  onUnauthorized: () => void
}

const PAGE_SIZE = 20

const FILTER_OPTIONS: { id: FilterMode; label: string }[] = [
  { id: 'recent', label: 'Last 4' },
  { id: 'today', label: 'Today' },
  { id: 'date', label: 'Date' },
  { id: 'range', label: 'Between' },
  { id: 'all', label: 'All' },
]

export default function ReadingsSection({
  token,
  onUnauthorized,
}: ReadingsSectionProps) {
  const today = getTodayString()
  const [filter, setFilter] = useState<FilterMode>('recent')
  const [selectedDate, setSelectedDate] = useState(today)
  const [fromDate, setFromDate] = useState(today)
  const [toDate, setToDate] = useState(today)
  const [page, setPage] = useState(1)
  const [readings, setReadings] = useState<Reading[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 4,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const activeLimit = filter === 'recent' ? 4 : PAGE_SIZE

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    const params = new URLSearchParams({
      page: String(page),
      limit: String(activeLimit),
    })

    if (filter === 'today') {
      params.set('today', 'true')
    } else if (filter === 'date' && selectedDate) {
      params.set('date', selectedDate)
    } else if (filter === 'range') {
      if (fromDate) params.set('from', fromDate)
      if (toDate) params.set('to', toDate)
    }

    async function loadReadings() {
      setLoading(true)
      setError(null)

      try {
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
            setPagination((prev) => ({ ...prev, total: 0, totalPages: 0, hasNext: false, hasPrev: false }))
            setError(data?.message || 'Could not load readings.')
          }
          return
        }

        if (!cancelled) {
          const list: Reading[] = Array.isArray(data?.readings) ? data.readings : []
          const nextPagination: Pagination = data?.pagination ?? {
            page,
            limit: activeLimit,
            total: list.length,
            totalPages: list.length > 0 ? 1 : 0,
            hasNext: false,
            hasPrev: page > 1,
          }

          if (list.length === 0 && page > 1 && nextPagination.totalPages >= 1) {
            setPage(nextPagination.totalPages)
            return
          }

          setReadings(list)
          setPagination(nextPagination)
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

    loadReadings()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [token, filter, selectedDate, fromDate, toDate, page, activeLimit, refreshKey, onUnauthorized])

  function changeFilter(nextFilter: FilterMode) {
    setFilter(nextFilter)
    setPage(1)
  }

  function refresh() {
    setRefreshKey((k) => k + 1)
  }

  const startIndex = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1
  const endIndex = Math.min(pagination.page * pagination.limit, pagination.total)

  return (
    <div className="mt-8 space-y-6">
      <ReadingForm
        token={token}
        onAdded={refresh}
        onUnauthorized={onUnauthorized}
      />

      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-neutral-900">
            {filter === 'recent' ? 'Last 4 readings' : 'Readings'}
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => changeFilter(opt.id)}
                className={`px-2.5 py-1 text-xs rounded border cursor-pointer transition-colors ${filter === opt.id
                  ? 'bg-neutral-900 text-white border-neutral-900'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {filter === 'date' && (
          <div className="mt-3 flex items-center gap-2">
            <label
              htmlFor="filter-date"
              className="text-xs text-neutral-600"
            >
              Date
            </label>
            <input
              id="filter-date"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value)
                setPage(1)
              }}
              className="h-8 px-2 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
            />
          </div>
        )}

        {filter === 'range' && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="filter-from"
                className="text-xs text-neutral-600"
              >
                From
              </label>
              <input
                id="filter-from"
                type="date"
                max={today}
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value)
                  setPage(1)
                }}
                className="h-8 px-2 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="filter-to"
                className="text-xs text-neutral-600"
              >
                To
              </label>
              <input
                id="filter-to"
                type="date"
                max={today}
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value)
                  setPage(1)
                }}
                className="h-8 px-2 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
              />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-3 px-3 py-2 text-sm rounded border border-red-200 bg-red-50 text-red-700"
          >
            {error}
          </div>
        )}

        <div className="mt-3 bg-white border border-neutral-200 rounded-md overflow-hidden">
          {loading ? (
            <p className="px-4 py-6 text-sm text-neutral-500">
              Loading readings...
            </p>
          ) : readings.length === 0 ? (
            <p className="px-4 py-6 text-sm text-neutral-500">
              No readings found.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-200">
              {readings.map((reading) => (
                <ReadingRow
                  key={reading.id}
                  reading={reading}
                  token={token}
                  onChanged={refresh}
                  onUnauthorized={onUnauthorized}
                />
              ))}
            </ul>
          )}
        </div>

        {filter === 'recent' && !loading && pagination.total > 4 && (
          <p className="mt-2 text-xs text-neutral-500">
            Showing latest 4 of {pagination.total} readings.{' '}
            <button
              type="button"
              onClick={() => changeFilter('all')}
              className="text-neutral-800 underline underline-offset-2 cursor-pointer"
            >
              View all
            </button>
          </p>
        )}

        {filter !== 'recent' && !loading && pagination.totalPages > 1 && (
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-neutral-600">
            <span>
              Showing {startIndex}–{endIndex} of {pagination.total}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrev}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Previous
              </button>
              <span className="tabular-nums px-1">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.hasNext}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

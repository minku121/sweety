import { useState, type FormEvent } from 'react'
import {
  READING_SLOTS,
  SLOT_LABELS,
  formatReadingDate,
  getTodayString,
  type Reading,
  type ReadingSlot,
} from '../types/reading'

interface ReadingRowProps {
  reading: Reading
  token: string
  onChanged: () => void
  onUnauthorized: () => void
}

export default function ReadingRow({
  reading,
  token,
  onChanged,
  onUnauthorized,
}: ReadingRowProps) {
  const today = getTodayString()
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [date, setDate] = useState(reading.reading_date)
  const [slot, setSlot] = useState<ReadingSlot>(reading.slot)
  const [value, setValue] = useState(String(reading.value))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function startEdit() {
    setDate(reading.reading_date)
    setSlot(reading.slot)
    setValue(String(reading.value))
    setError(null)
    setConfirmingDelete(false)
    setEditing(true)
  }

  function cancelEdit() {
    setEditing(false)
    setError(null)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const trimmed = value.trim()
    if (!trimmed) {
      setError('Please enter a glucose value.')
      return
    }

    setBusy(true)
    try {
      const res = await fetch(`/api/readings/${reading.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reading_date: date,
          slot,
          value: trimmed,
        }),
      })

      if (res.status === 401) {
        onUnauthorized()
        return
      }

      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.message || 'Could not update reading.')
        return
      }

      setEditing(false)
      onChanged()
    } catch {
      setError('Could not connect to the server.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setError(null)
    setBusy(true)
    try {
      const res = await fetch(`/api/readings/${reading.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.status === 401) {
        onUnauthorized()
        return
      }

      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.message || 'Could not delete reading.')
        setConfirmingDelete(false)
        return
      }

      onChanged()
    } catch {
      setError('Could not connect to the server.')
    } finally {
      setBusy(false)
    }
  }

  if (editing) {
    return (
      <li className="px-4 py-3 bg-neutral-50">
        <form
          onSubmit={handleSave}
          noValidate
          className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_110px_auto] gap-2 items-center"
        >
          <input
            type="date"
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Reading date"
            className="h-8 px-2 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
          />

          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value as ReadingSlot)}
            aria-label="Time slot"
            className="h-8 px-2 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
          >
            {READING_SLOTS.map((key) => (
              <option key={key} value={key}>
                {SLOT_LABELS[key]}
              </option>
            ))}
          </select>

          <input
            type="number"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label="Glucose value in mg/dl"
            className="h-8 px-2 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
          />

          <div className="flex items-center gap-2 justify-end">
            <button
              type="submit"
              disabled={busy}
              className="h-8 px-3 rounded bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-60 cursor-pointer transition-colors"
            >
              {busy ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              disabled={busy}
              className="h-8 px-3 rounded border border-neutral-300 text-neutral-700 text-xs hover:bg-white cursor-pointer transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="mt-2 text-xs text-red-700">
            {error}
          </p>
        )}
      </li>
    )
  }

  return (
    <li className="px-4 py-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-sm text-neutral-600 min-w-[100px]">
            {formatReadingDate(reading.reading_date)}
          </span>
          <span className="text-sm text-neutral-900 min-w-[130px]">
            {SLOT_LABELS[reading.slot]}
          </span>
          <span className="text-sm font-semibold text-neutral-900 tabular-nums">
            {reading.value}{' '}
            <span className="font-normal text-neutral-500">mg/dl</span>
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {confirmingDelete ? (
            <>
              <span className="text-neutral-600">Delete?</span>
              <button
                type="button"
                onClick={handleDelete}
                disabled={busy}
                className="text-red-700 font-medium hover:underline cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={busy}
                className="text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={startEdit}
                className="text-neutral-700 hover:text-neutral-900 hover:underline cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  setConfirmingDelete(true)
                }}
                className="text-neutral-500 hover:text-red-700 hover:underline cursor-pointer"
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          {error}
        </p>
      )}
    </li>
  )
}

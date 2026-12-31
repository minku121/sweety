import { useState, type FormEvent } from 'react'
import {
  READING_SLOTS,
  SLOT_LABELS,
  getTodayString,
  type ReadingSlot,
} from '../types/reading'

interface ReadingFormProps {
  token: string
  onAdded: () => void
  onUnauthorized: () => void
}

export default function ReadingForm({
  token,
  onAdded,
  onUnauthorized,
}: ReadingFormProps) {
  const today = getTodayString()
  const [date, setDate] = useState(today)
  const [slot, setSlot] = useState<ReadingSlot>('MORNING_FASTING')
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const trimmed = value.trim()
    if (!trimmed) {
      setError('Please enter a glucose value.')
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/readings', {
        method: 'POST',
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
        setError(data?.message || 'Could not add reading.')
        return
      }

      setValue('')
      setSuccess('Reading added.')
      onAdded()
    } catch {
      setError('Could not connect to the server.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white border border-neutral-200 rounded-md p-5">
      <h2 className="text-sm font-semibold text-neutral-900">Add reading</h2>

      {error && (
        <div
          role="alert"
          className="mt-3 px-3 py-2 text-sm rounded border border-red-200 bg-red-50 text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-3 px-3 py-2 text-sm rounded border border-neutral-300 bg-neutral-50 text-neutral-800"
        >
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_1fr_130px_auto] gap-3 items-end"
      >
        <div>
          <label
            htmlFor="reading-date"
            className="block text-xs font-medium text-neutral-600 mb-1"
          >
            Date
          </label>
          <input
            id="reading-date"
            type="date"
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full h-9 px-2.5 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
          />
        </div>

        <div>
          <label
            htmlFor="reading-slot"
            className="block text-xs font-medium text-neutral-600 mb-1"
          >
            Time slot
          </label>
          <select
            id="reading-slot"
            value={slot}
            onChange={(e) => setSlot(e.target.value as ReadingSlot)}
            className="w-full h-9 px-2.5 text-sm rounded border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-800"
          >
            {READING_SLOTS.map((key) => (
              <option key={key} value={key}>
                {SLOT_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="reading-value"
            className="block text-xs font-medium text-neutral-600 mb-1"
          >
            Value (mg/dl)
          </label>
          <input
            id="reading-value"
            type="number"
            inputMode="numeric"
            placeholder="e.g. 120"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full h-9 px-2.5 text-sm rounded border border-neutral-300 bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-800"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-9 px-4 rounded bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer transition-colors whitespace-nowrap"
        >
          {saving ? 'Adding...' : 'Add'}
        </button>
      </form>
    </div>
  )
}

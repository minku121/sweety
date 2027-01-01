import { useState } from 'react'
import type { UserProfile } from '../hooks/useAuth'
import ReadingsSection from './ReadingsSection'
import ReportsSection from './ReportsSection'

type DashboardTab = 'readings' | 'reports'

interface DashboardProps {
    token: string
    user: UserProfile | null
    loading: boolean
    error: string | null
    onRetry: () => void
    onUnauthorized: () => void
}

function formatDate(iso: string) {
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return '—'
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    })
}

export default function Dashboard({
    token,
    user,
    loading,
    error,
    onRetry,
    onUnauthorized,
}: DashboardProps) {
    const [tab, setTab] = useState<DashboardTab>('readings')

    if (loading && !user) {
        return (
            <section className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-12">
                <p className="text-sm text-neutral-600">Loading your profile...</p>
            </section>
        )
    }

    if (error && !user) {
        return (
            <section className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-12">
                <div
                    role="alert"
                    className="bg-white border border-red-200 rounded-md p-5"
                >
                    <p className="text-sm text-red-700">{error}</p>
                    <button
                        type="button"
                        onClick={onRetry}
                        className="mt-3 px-3 py-1.5 text-sm rounded border border-neutral-300 text-neutral-800 hover:bg-neutral-50 cursor-pointer transition-colors"
                    >
                        Try again
                    </button>
                </div>
            </section>
        )
    }

    if (!user) return null

    return (
        <section className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-8 pb-12">
            <h1 className="text-2xl font-semibold text-neutral-900">
                Hello, {user.name}
            </h1>
            <p className="text-sm text-neutral-600 mt-1">
                {user.email} · Member since {formatDate(user.created_at)}
            </p>

            <div className="mt-6 flex items-center gap-6 border-b border-neutral-200">
                <button
                    type="button"
                    onClick={() => setTab('readings')}
                    className={`pb-2.5 text-sm cursor-pointer border-b-2 -mb-px transition-colors ${tab === 'readings'
                        ? 'border-neutral-900 text-neutral-900 font-medium'
                        : 'border-transparent text-neutral-500 hover:text-neutral-900'
                        }`}
                >
                    Readings
                </button>
                <button
                    type="button"
                    onClick={() => setTab('reports')}
                    className={`pb-2.5 text-sm cursor-pointer border-b-2 -mb-px transition-colors ${tab === 'reports'
                        ? 'border-neutral-900 text-neutral-900 font-medium'
                        : 'border-transparent text-neutral-500 hover:text-neutral-900'
                        }`}
                >
                    Reports
                </button>
            </div>

            {tab === 'readings' ? (
                <ReadingsSection token={token} onUnauthorized={onUnauthorized} />
            ) : (
                <ReportsSection token={token} onUnauthorized={onUnauthorized} />
            )}
        </section>
    )
}

import { useState, type FormEvent } from 'react'

interface LoginFormProps {
  initialEmail?: string
  notice?: string | null
  onSuccess: (email: string, token: string) => void
  onSwitchToSignup: () => void
}

export default function LoginForm({
  initialEmail = '',
  notice,
  onSuccess,
  onSwitchToSignup,
}: LoginFormProps) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      })

      const data = await res.json().catch(() => null)

      if (!res.ok || !data?.token) {
        setError(data?.message || 'Invalid email or password.')
        return
      }

      onSuccess(trimmedEmail, data.token)
    } catch {
      setError('Could not connect to the server. Make sure it is running.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-sm bg-white border border-neutral-200 rounded-md p-6">
      <h1 className="text-xl font-semibold text-neutral-900">Log in</h1>
      <p className="text-sm text-neutral-600 mt-1">
        Sign in to your Sweety account.
      </p>

      {notice && (
        <div
          role="status"
          className="mt-4 px-3 py-2 text-sm rounded border border-neutral-300 bg-neutral-50 text-neutral-800"
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 px-3 py-2 text-sm rounded border border-red-200 bg-red-50 text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-neutral-800 mb-1"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-10 px-3 text-sm rounded border border-neutral-300 bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-800"
            required
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-neutral-800 mb-1"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full h-10 pl-3 pr-14 text-sm rounded border border-neutral-300 bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-800"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-500 hover:text-neutral-800 cursor-pointer"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-10 rounded bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="mt-5 text-sm text-neutral-600 text-center">
        Don&apos;t have an account?{' '}
        <button
          type="button"
          onClick={onSwitchToSignup}
          className="text-neutral-900 underline underline-offset-2 hover:text-neutral-700 cursor-pointer"
        >
          Sign up
        </button>
      </p>
    </div>
  )
}

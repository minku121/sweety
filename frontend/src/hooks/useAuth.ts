import { useCallback, useEffect, useState } from 'react'
import type { AuthPage } from '../components/Navbar'

const TOKEN_KEY = 'sweety_token'
const EMAIL_KEY = 'sweety_email'

export interface UserProfile {
  id: string
  name: string
  email: string
  created_at: string
  updated_at: string
}

function getPageFromHash(): AuthPage {
  return window.location.hash === '#signup' ? 'signup' : 'login'
}

export function useAuth() {
  const [page, setPage] = useState<AuthPage>(getPageFromHash)
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY)
  )
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY)
    const savedEmail = localStorage.getItem(EMAIL_KEY)
    return savedToken && savedEmail ? savedEmail : null
  })
  const [user, setUser] = useState<UserProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState<boolean>(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  )
  const [profileError, setProfileError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [prefillEmail, setPrefillEmail] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    function onHashChange() {
      setPage(getPageFromHash())
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()
    let cancelled = false

    async function loadProfile() {
      setProfileLoading(true)
      setProfileError(null)

      try {
        const res = await fetch('/api/me/info', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        })

        if (res.status === 401 || res.status === 404) {
          if (cancelled) return
          localStorage.removeItem(TOKEN_KEY)
          localStorage.removeItem(EMAIL_KEY)
          setToken(null)
          setUser(null)
          setUserEmail(null)
          setProfileLoading(false)
          setNotice('Your session expired. Please log in again.')
          setPage('login')
          window.location.hash = 'login'
          return
        }

        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.user) {
          if (cancelled) return
          setProfileError(data?.message || 'Could not load your profile.')
          return
        }

        if (cancelled) return
        setUser(data.user)
        setUserEmail(data.user.email)
        localStorage.setItem(EMAIL_KEY, data.user.email)
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        if (!cancelled) {
          setProfileError('Could not connect to the server.')
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false)
        }
      }
    }

    loadProfile()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [token, reloadKey])

  function navigate(target: AuthPage) {
    setNotice(null)
    setPage(target)
    window.location.hash = target
  }

  function login(email: string, nextToken: string) {
    localStorage.setItem(TOKEN_KEY, nextToken)
    localStorage.setItem(EMAIL_KEY, email)
    setToken(nextToken)
    setUserEmail(email)
    setUser(null)
    setProfileError(null)
    setProfileLoading(true)
    setNotice(null)
    window.location.hash = 'dashboard'
  }

  function signup(email: string) {
    setPrefillEmail(email)
    setNotice('Account created. You can log in now.')
    setPage('login')
    window.location.hash = 'login'
  }

  const expireSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EMAIL_KEY)
    setToken(null)
    setUser(null)
    setUserEmail(null)
    setProfileError(null)
    setProfileLoading(false)
    setNotice('Your session expired. Please log in again.')
    setPage('login')
    window.location.hash = 'login'
  }, [])

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EMAIL_KEY)
    setToken(null)
    setUser(null)
    setUserEmail(null)
    setProfileError(null)
    setProfileLoading(false)
    setNotice(null)
    setPage('login')
    window.location.hash = 'login'
  }

  function retryProfile() {
    setReloadKey((k) => k + 1)
  }

  return {
    page,
    token,
    user,
    userEmail,
    profileLoading,
    profileError,
    prefillEmail,
    notice,
    navigate,
    login,
    signup,
    logout,
    expireSession,
    retryProfile,
  }
}

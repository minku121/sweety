import { useEffect, useState } from 'react'
import type { AuthPage } from '../components/Navbar'

const TOKEN_KEY = 'sweety_token'
const EMAIL_KEY = 'sweety_email'

function getPageFromHash(): AuthPage {
  return window.location.hash === '#signup' ? 'signup' : 'login'
}

export function useAuth() {
  const [page, setPage] = useState<AuthPage>(getPageFromHash)
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    const email = localStorage.getItem(EMAIL_KEY)
    return token && email ? email : null
  })
  const [prefillEmail, setPrefillEmail] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    function onHashChange() {
      setPage(getPageFromHash())
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  function navigate(target: AuthPage) {
    setNotice(null)
    setPage(target)
    window.location.hash = target
  }

  function login(email: string, token: string) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(EMAIL_KEY, email)
    setUserEmail(email)
    setNotice(null)
    window.location.hash = 'dashboard'
  }

  function signup(email: string) {
    setPrefillEmail(email)
    setNotice('Account created. You can log in now.')
    setPage('login')
    window.location.hash = 'login'
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EMAIL_KEY)
    setUserEmail(null)
    setNotice(null)
    setPage('login')
    window.location.hash = 'login'
  }

  return {
    page,
    userEmail,
    prefillEmail,
    notice,
    navigate,
    login,
    signup,
    logout,
  }
}

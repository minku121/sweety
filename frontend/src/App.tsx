import Navbar from './components/Navbar'
import LoginForm from './components/LoginForm'
import SignupForm from './components/SignupForm'
import Dashboard from './components/Dashboard'
import { useAuth } from './hooks/useAuth'

export default function App() {
  const {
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
  } = useAuth()

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        currentPage={page}
        isAuthenticated={Boolean(token)}
        displayName={user?.name || userEmail}
        onNavigate={navigate}
        onLogout={logout}
      />

      <main className="flex-1">
        {token ? (
          <Dashboard
            token={token}
            user={user}
            loading={profileLoading}
            error={profileError}
            onRetry={retryProfile}
            onUnauthorized={expireSession}
          />
        ) : (
          <div className="flex items-start justify-center px-4 pt-14 sm:pt-20 pb-12">
            {page === 'login' ? (
              <LoginForm
                key={prefillEmail}
                initialEmail={prefillEmail}
                notice={notice}
                onSuccess={login}
                onSwitchToSignup={() => navigate('signup')}
              />
            ) : (
              <SignupForm
                onSuccess={signup}
                onSwitchToLogin={() => navigate('login')}
              />
            )}
          </div>
        )}
      </main>
    </div>
  )
}

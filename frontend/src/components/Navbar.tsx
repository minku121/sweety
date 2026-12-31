export type AuthPage = 'login' | 'signup'

interface NavbarProps {
  currentPage: AuthPage
  isAuthenticated: boolean
  displayName: string | null
  onNavigate: (page: AuthPage) => void
  onLogout: () => void
}

export default function Navbar({
  currentPage,
  isAuthenticated,
  displayName,
  onNavigate,
  onLogout,
}: NavbarProps) {
  return (
    <header className="w-full bg-white border-b border-neutral-200">
      <nav className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <a
          href={isAuthenticated ? '#dashboard' : '#login'}
          onClick={(e) => {
            e.preventDefault()
            if (!isAuthenticated) onNavigate('login')
          }}
          className="text-lg font-semibold tracking-tight text-neutral-900"
        >
          Sweety
        </a>

        <div className="flex items-center gap-4 text-sm">
          {isAuthenticated ? (
            <>
              {displayName && (
                <span className="text-neutral-600 hidden sm:inline truncate max-w-[200px]">
                  {displayName}
                </span>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="px-3 py-1.5 rounded border border-neutral-300 text-neutral-800 hover:bg-neutral-50 cursor-pointer transition-colors"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className={`cursor-pointer transition-colors ${
                  currentPage === 'login'
                    ? 'text-neutral-900 font-medium'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className={`px-3 py-1.5 rounded cursor-pointer transition-colors ${
                  currentPage === 'signup'
                    ? 'bg-neutral-800 text-white'
                    : 'bg-neutral-900 text-white hover:bg-neutral-800'
                }`}
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

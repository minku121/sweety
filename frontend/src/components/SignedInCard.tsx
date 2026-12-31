interface SignedInCardProps {
  email: string
  onLogout: () => void
}

export default function SignedInCard({ email, onLogout }: SignedInCardProps) {
  return (
    <div className="w-full max-w-sm bg-white border border-neutral-200 rounded-md p-6">
      <h1 className="text-xl font-semibold text-neutral-900">Signed in</h1>
      <p className="text-sm text-neutral-600 mt-2">
        You are logged in as{' '}
        <span className="text-neutral-900 font-medium">{email}</span>.
      </p>
      <button
        type="button"
        onClick={onLogout}
        className="mt-5 w-full h-10 rounded border border-neutral-300 text-neutral-800 text-sm font-medium hover:bg-neutral-50 cursor-pointer transition-colors"
      >
        Log out
      </button>
    </div>
  )
}

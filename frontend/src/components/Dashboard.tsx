interface DashboardProps {
  email: string
}

export default function Dashboard({ email }: DashboardProps) {
  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-12">
      <h1 className="text-2xl font-semibold text-neutral-900">
        Hello {email}
      </h1>
      <p className="text-sm text-neutral-600 mt-1">
        Welcome to your Sweety dashboard.
      </p>
    </section>
  )
}

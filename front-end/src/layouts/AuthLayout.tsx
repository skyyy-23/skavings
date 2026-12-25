import { Link, Outlet } from 'react-router-dom'

export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex size-9 items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white">
            S
          </div>
          <div>
            <Link to="/login" className="text-base font-semibold tracking-tight text-brand">
              Skavings
            </Link>
            <p className="text-xs text-muted-foreground">Personal finance</p>
          </div>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Outlet />
      </main>
    </div>
  )
}

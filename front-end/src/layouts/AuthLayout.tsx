import { Link, Outlet } from 'react-router-dom'
import { BrandLogo } from '@/components/BrandLogo'

export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <Link to="/login" className="flex items-center gap-3">
            <BrandLogo />
            <div>
              <p className="text-base font-semibold tracking-tight text-brand">Skavings</p>
              <p className="text-xs text-muted-foreground">Personal finance</p>
            </div>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Outlet />
      </main>
    </div>
  )
}

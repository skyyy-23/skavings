import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, PiggyBank, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'

const navItems = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, enabled: true },
  { label: 'Accounts', icon: Wallet, enabled: false },
  { label: 'Savings', icon: PiggyBank, enabled: false },
]

export function AppLayout() {
  return (
    <div className="min-h-svh bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white">
              S
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-brand">Skavings</p>
              <p className="text-xs text-muted-foreground">Personal finance foundation</p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            {navItems.map((item) => {
              const Icon = item.icon

              if (!item.enabled || !item.to) {
                return (
                  <span
                    key={item.label}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm text-muted-foreground"
                  >
                    <Icon className="size-4" />
                    {item.label}
                    <span className="text-[10px] uppercase tracking-wide">Soon</span>
                  </span>
                )
              }

              return (
                <Button key={item.label} variant="ghost" size="sm" asChild>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      isActive ? 'bg-accent text-brand' : undefined
                    }
                  >
                    <Icon className="size-4" />
                    {item.label}
                  </NavLink>
                </Button>
              )
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}

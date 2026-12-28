import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  ArrowRightLeft,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Tags,
  Target,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { BrandLogo } from '@/components/BrandLogo'
import { Button } from '@/components/ui/button'

const navItems = [
  { label: 'Overview', to: '/', icon: LayoutDashboard, enabled: true },
  { label: 'Accounts', to: '/accounts', icon: Wallet, enabled: true },
  { label: 'Categories', to: '/categories', icon: Tags, enabled: true },
  { label: 'Transactions', to: '/transactions', icon: ArrowLeftRight, enabled: true },
  { label: 'Budgets', to: '/budgets', icon: Target, enabled: true },
  { label: 'Savings', to: '/savings', icon: PiggyBank, enabled: true },
  { label: 'Transfers', to: '/transfers', icon: ArrowRightLeft, enabled: true },
]

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const handleLogout = async () => {
    setIsLoggingOut(true)

    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <div className="min-h-svh bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <div>
              <p className="text-base font-semibold tracking-tight text-brand">Skavings</p>
              <p className="text-xs text-muted-foreground">{user?.name ?? 'Personal finance'}</p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
                      end={item.to === '/'}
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
            <Button variant="danger" size="sm" onClick={() => void handleLogout()} disabled={isLoggingOut}>
              <LogOut className="size-4" />
              {isLoggingOut ? 'Signing out...' : 'Logout'}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}

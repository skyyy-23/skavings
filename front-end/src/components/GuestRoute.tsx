import { Navigate, Outlet } from 'react-router-dom'
import { BrandLoader } from '@/components/BrandLoader'
import { useAuth } from '@/context/AuthContext'

export function GuestRoute() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return <BrandLoader fullScreen size="lg" label="Checking your session" />
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}

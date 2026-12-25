import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import axios from 'axios'
import { api, ensureCsrfCookie } from '@/lib/api'
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '@/types/auth'

type AuthContextValue = {
  user: User | null
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadUser = useCallback(async () => {
    try {
      const response = await api.get<AuthResponse>('/me')
      setUser(response.data.data)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setUser(null)
        return
      }

      setUser(null)
    }
  }, [])

  useEffect(() => {
    void loadUser().finally(() => {
      setIsLoading(false)
    })
  }, [loadUser])

  const login = useCallback(async (payload: LoginPayload) => {
    await ensureCsrfCookie()
    const response = await api.post<AuthResponse>('/login', payload)
    setUser(response.data.data)
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    await ensureCsrfCookie()
    const response = await api.post<AuthResponse>('/register', payload)
    setUser(response.data.data)
  }, [])

  const logout = useCallback(async () => {
    await ensureCsrfCookie()
    await api.post('/logout')
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.')
  }

  return context
}

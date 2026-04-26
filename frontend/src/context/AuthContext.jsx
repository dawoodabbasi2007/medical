import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/apiServices'
import { ROLES } from '../utils/constants'

const AuthContext = createContext(null)
const SESSION_KEY = 'quad-solutions-auth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem(SESSION_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        if (parsed?.user && parsed?.access_token) {
          setUser(parsed.user)
          setSession({ access_token: parsed.access_token, refresh_token: parsed.refresh_token })
        }
      } catch {
        localStorage.removeItem(SESSION_KEY)
      }
    }
    setLoading(false)
  }, [])

  const persist = useCallback((userData, sessionData) => {
    setUser(userData)
    setSession(sessionData)
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user: userData, ...sessionData }))
  }, [])

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload)
    const data = res.data?.data || {}
    if (data.user && data.session) persist(data.user, data.session)
    return res.data
  }, [persist])

  const login = useCallback(async (email, password) => {
    const res = await authService.login({ email, password })
    const data = res.data?.data || {}
    if (data.user && data.session) persist(data.user, data.session)
    return res.data
  }, [persist])

  const logout = useCallback(async () => {
    try { await authService.logout() } catch {}
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
    setSession(null)
  }, [])

  const updateUser = useCallback((fields) => {
    setUser(prev => {
      const next = { ...prev, ...fields }
      const stored = localStorage.getItem(SESSION_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        localStorage.setItem(SESSION_KEY, JSON.stringify({ ...parsed, user: next }))
      }
      return next
    })
  }, [])

  const value = useMemo(() => ({
    user,
    session,
    loading,
    isLoggedIn: Boolean(user && session?.access_token),
    isAdmin: user?.role === ROLES.ADMIN || user?.role === ROLES.SUPER_ADMIN,
    isSuperAdmin: user?.role === ROLES.SUPER_ADMIN,
    register,
    login,
    logout,
    updateUser,
  }), [user, session, loading, register, login, logout, updateUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

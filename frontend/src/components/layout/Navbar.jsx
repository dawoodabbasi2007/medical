import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const onLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white/90 px-6 py-4 backdrop-blur">
      <div>
        <div className="text-lg font-semibold text-slate-900">Quad Solutions</div>
        <div className="text-xs text-slate-500">Credentialing management</div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-slate-600">{user?.full_name || user?.email || 'Guest'}</span>
        {user ? (
          <button onClick={onLogout} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white">Logout</button>
        ) : null}
      </div>
    </header>
  )
}

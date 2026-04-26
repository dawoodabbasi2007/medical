/**
 * pages/auth/Login.jsx
 * Professional login page with brand aesthetics.
 */
import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, HeartPulse, AlertCircle, Mail, Lock, ArrowRight } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/helpers'
import toast from 'react-hot-toast'

const Login = () => {
  const [form,    setForm]    = useState({ email: '', password: '' })
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')

  const { login, isLoggedIn, isAdmin } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  // If already logged in, redirect
  useEffect(() => {
    if (isLoggedIn) {
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
    }
  }, [isLoggedIn, isAdmin, navigate])

  // Show session-expired message from URL param
  useEffect(() => {
    if (location.search.includes('session=expired')) {
      toast.error('Your session expired. Please sign in again.')
    }
  }, [location.search])

  const handleChange = (e) => {
    setError('')
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await login(form.email.trim().toLowerCase(), form.password)
      toast.success(`Welcome back, ${res.data?.user?.full_name?.split(' ')[0] || 'there'}!`)
      const from = location.state?.from?.pathname
      const dest = from || (res.data?.user?.role?.includes('admin') ? '/admin' : '/dashboard')
      navigate(dest, { replace: true })
    } catch (err) {
      const msg = getErrorMessage(err)
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen auth-bg flex">

      {/* ── Left: Brand panel (desktop) ──────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 flex-col justify-between p-12 relative overflow-hidden">

        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/5" />
          <div className="absolute bottom-0 -left-16 w-80 h-80 rounded-full bg-white/5" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-brand-600/30 blur-3xl" />
        </div>

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <HeartPulse size={22} className="text-white" />
          </div>
          <div>
            <p className="font-display text-white text-xl">Quad Solutions</p>
            <p className="text-white/50 text-xs">Medical Credentialing</p>
          </div>
        </div>

        {/* Center content */}
        <div className="relative">
          <h2 className="font-display text-4xl text-white leading-tight mb-4">
            Streamline Your<br />
            <span className="text-brand-300">Credentialing</span><br />
            Process
          </h2>
          <p className="text-white/60 text-sm leading-relaxed max-w-xs">
            Manage medical credentials, track applications, and get faster approvals — all in one secure platform.
          </p>

          {/* Feature pills */}
          <div className="mt-8 flex flex-col gap-3">
            {[
              'Secure document storage',
              'Real-time application tracking',
              'Expert credentialing support',
            ].map(f => (
              <div key={f} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-brand-400/30 flex items-center justify-center flex-shrink-0">
                  <div className="w-2 h-2 rounded-full bg-brand-300" />
                </div>
                <span className="text-white/70 text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom stats */}
        <div className="relative grid grid-cols-3 gap-4">
          {[
            { num: '2,400+', label: 'Providers credentialed' },
            { num: '98%',    label: 'Approval rate'          },
            { num: '5 days', label: 'Avg. processing time'   },
          ].map(({ num, label }) => (
            <div key={label} className="text-center">
              <p className="text-white font-display text-2xl">{num}</p>
              <p className="text-white/40 text-xs mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right: Login form ─────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md animate-slide-up">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
              <HeartPulse size={17} className="text-white" />
            </div>
            <span className="font-display text-xl text-slate-900">Quad <span className="text-brand-600">Solutions</span></span>
          </div>

          <div className="mb-8">
            <h1 className="font-display text-3xl text-slate-900">Welcome back</h1>
            <p className="text-slate-500 mt-1.5 text-sm">
              Sign in to your credentialing account
            </p>
          </div>

          {/* Error alert */}
          {error && (
            <div className="mb-5 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl animate-fade-in">
              <AlertCircle size={17} className="text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Email */}
            <div>
              <label className="label" htmlFor="email">Email address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="input pl-10"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label mb-0" htmlFor="password">Password</label>
                <button
                  type="button"
                  className="text-xs text-brand-600 hover:text-brand-700 font-medium"
                  tabIndex={-1}
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="input pl-10 pr-10"
                  disabled={loading}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPwd(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full btn-lg mt-2 group"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-7 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-slate-400 text-xs">or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Register link */}
          <p className="text-center text-sm text-slate-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-brand-600 font-semibold hover:text-brand-700 underline underline-offset-2">
              Create one free
            </Link>
          </p>

          {/* Admin demo hint */}
          <div className="mt-8 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-xs text-slate-500 text-center">
              <span className="font-semibold text-slate-700">Demo:</span>
              {' '}Use your registered credentials. Admins are promoted via the Supabase dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login

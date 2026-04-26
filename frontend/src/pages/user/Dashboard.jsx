/**
 * pages/user/Dashboard.jsx
 * User dashboard home — stats, recent applications, quick actions.
 */
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText, Clock, CheckCircle, XCircle, Upload,
  ArrowRight, AlertCircle, RefreshCw, Plus, MessageSquare,
} from 'lucide-react'
import { applicationService } from '../../services/apiServices'
import { useAuth } from '../../context/AuthContext'
import StatusBadge from '../../components/common/StatusBadge'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatDate, timeAgo, getErrorMessage } from '../../utils/helpers'

// ── Stat card ────────────────────────────────────────────────
const StatCard = ({ icon: Icon, label, value, color, bg, delay = 0 }) => (
  <div
    className="card flex items-center gap-4 animate-slide-up"
    style={{ animationDelay: `${delay}ms` }}
  >
    <div className={`w-12 h-12 rounded-2xl ${bg} flex items-center justify-center flex-shrink-0`}>
      <Icon size={22} className={color} />
    </div>
    <div>
      <p className="text-2xl font-display text-slate-900">{value}</p>
      <p className="text-sm text-slate-500 mt-0.5">{label}</p>
    </div>
  </div>
)

// ── Quick action card ─────────────────────────────────────────
const ActionCard = ({ icon: Icon, title, desc, to, color, delay = 0 }) => (
  <Link
    to={to}
    className="card-hover flex items-start gap-4 animate-slide-up group"
    style={{ animationDelay: `${delay}ms` }}
  >
    <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center flex-shrink-0`}>
      <Icon size={19} className="text-white" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="font-semibold text-slate-800 text-sm group-hover:text-brand-600 transition-colors">{title}</p>
      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{desc}</p>
    </div>
    <ArrowRight size={16} className="text-slate-300 group-hover:text-brand-500 group-hover:translate-x-0.5 transition-all mt-0.5" />
  </Link>
)

const UserDashboard = () => {
  const { user } = useAuth()
  const [applications, setApplications] = useState([])
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState('')

  const fetchApplications = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await applicationService.getAll({ page: 1, limit: 50 })
      setApplications(res.data.data || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchApplications() }, [])

  // ── Derived stats ──────────────────────────────────────────
  const total       = applications.length
  const pending     = applications.filter(a => a.status === 'pending').length
  const underReview = applications.filter(a => a.status === 'under_review').length
  const approved    = applications.filter(a => a.status === 'approved').length
  const rejected    = applications.filter(a => a.status === 'rejected').length
  const recent      = [...applications].sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at)).slice(0, 5)

  const firstName = user?.full_name?.split(' ')[0] || 'there'
  const hour      = new Date().getHours()
  const greeting  = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-8">

      {/* ── Welcome banner ────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 to-brand-500 p-6 text-white">
        <div className="absolute right-0 top-0 w-64 h-full opacity-10">
          <div className="absolute top-4 right-4 w-32 h-32 rounded-full border-4 border-white" />
          <div className="absolute -bottom-8 right-16 w-48 h-48 rounded-full border-4 border-white" />
        </div>
        <div className="relative">
          <p className="text-brand-200 text-sm font-medium">{greeting},</p>
          <h2 className="font-display text-2xl mt-0.5">{firstName} 👋</h2>
          <p className="text-brand-100 text-sm mt-2 max-w-md">
            {total === 0
              ? 'Welcome to Quad Solutions! Submit your first credentialing application to get started.'
              : `You have ${total} application${total > 1 ? 's' : ''} on file. ${pending + underReview > 0 ? `${pending + underReview} awaiting review.` : 'All processed!'}`
            }
          </p>
          {total === 0 && (
            <Link to="/dashboard/submit" className="mt-4 inline-flex items-center gap-2 bg-white text-brand-700 font-semibold text-sm px-4 py-2 rounded-xl hover:bg-brand-50 transition-colors">
              <Plus size={16} /> Submit First Application
            </Link>
          )}
        </div>
      </div>

      {/* ── Stats grid ───────────────────────────────────── */}
      {loading ? (
        <div className="flex justify-center py-8"><LoadingSpinner size="lg" text="Loading your data…" /></div>
      ) : error ? (
        <div className="card flex items-center gap-3 text-red-600 border-red-200 bg-red-50">
          <AlertCircle size={18} />
          <span className="text-sm">{error}</span>
          <button onClick={fetchApplications} className="ml-auto btn-secondary btn-sm flex items-center gap-1.5">
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={FileText}     label="Total Applications" value={total}       color="text-brand-600"   bg="bg-brand-50"   delay={0}   />
            <StatCard icon={Clock}        label="Pending Review"     value={pending + underReview} color="text-amber-500"   bg="bg-amber-50"   delay={60}  />
            <StatCard icon={CheckCircle}  label="Approved"           value={approved}    color="text-emerald-500" bg="bg-emerald-50" delay={120} />
            <StatCard icon={XCircle}      label="Rejected"           value={rejected}    color="text-red-500"     bg="bg-red-50"     delay={180} />
          </div>

          {/* ── Main content grid ─────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Recent applications (2/3 width) */}
            <div className="lg:col-span-2 card animate-slide-up" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-semibold text-slate-800">Recent Applications</h3>
                <Link to="/dashboard/applications" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
                  View all <ArrowRight size={13} />
                </Link>
              </div>

              {recent.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <FileText size={24} className="text-slate-400" />
                  </div>
                  <p className="text-slate-600 font-medium text-sm">No applications yet</p>
                  <p className="text-slate-400 text-xs mt-1">Submit your first credentialing request to get started</p>
                  <Link to="/dashboard/submit" className="btn-primary btn-sm mt-4 inline-flex">
                    <Plus size={14} /> Submit Application
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {recent.map(app => (
                    <Link
                      key={app.id}
                      to={`/dashboard/applications/${app.id}`}
                      className="flex items-center gap-4 py-3.5 hover:bg-slate-50/70 -mx-2 px-2 rounded-xl transition-colors group"
                    >
                      <div className="w-9 h-9 bg-brand-50 rounded-xl flex items-center justify-center flex-shrink-0">
                        <FileText size={16} className="text-brand-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-800 text-sm truncate group-hover:text-brand-600 transition-colors">
                          {app.provider_name}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">{app.specialty} · {timeAgo(app.submitted_at)}</p>
                      </div>
                      <StatusBadge status={app.status} />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Quick actions (1/3 width) */}
            <div className="space-y-3">
              <h3 className="font-semibold text-slate-800 mb-1">Quick Actions</h3>
              <ActionCard
                icon={Upload}        color="bg-brand-600"
                title="Submit New Request"
                desc="Start a new credentialing application"
                to="/dashboard/submit"
                delay={220}
              />
              <ActionCard
                icon={FileText}      color="bg-slate-700"
                title="View Applications"
                desc="Track all your submissions and statuses"
                to="/dashboard/applications"
                delay={260}
              />
              <ActionCard
                icon={MessageSquare} color="bg-emerald-600"
                title="Contact Support"
                desc="Get help from our credentialing team"
                to="/dashboard/support"
                delay={300}
              />

              {/* Status legend */}
              <div className="card mt-4 !p-4 animate-slide-up" style={{ animationDelay: '340ms' }}>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Status Guide</p>
                <div className="space-y-2">
                  {[
                    { s: 'pending',      desc: 'Awaiting initial review'  },
                    { s: 'under_review', desc: 'Being processed by team'  },
                    { s: 'approved',     desc: 'Credentialing complete'   },
                    { s: 'rejected',     desc: 'Action required'          },
                    { s: 'on_hold',      desc: 'Temporarily paused'       },
                  ].map(({ s, desc }) => (
                    <div key={s} className="flex items-center justify-between gap-2">
                      <StatusBadge status={s} />
                      <span className="text-xs text-slate-400">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default UserDashboard

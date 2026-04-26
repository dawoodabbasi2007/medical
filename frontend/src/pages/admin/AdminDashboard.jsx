/**
 * pages/admin/AdminDashboard.jsx
 * Full analytics dashboard with recharts.
 */
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users, FileText, CheckCircle, Clock, XCircle, MessageSquare,
  TrendingUp, ArrowRight, RefreshCw, AlertCircle, Activity,
  PauseCircle, BarChart3,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { adminService } from '../../services/apiServices'
import StatusBadge from '../../components/common/StatusBadge'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatDate, timeAgo, formatNumber, getErrorMessage } from '../../utils/helpers'

// ── Stat Card ─────────────────────────────────────────────────
const StatCard = ({ icon: Icon, label, value, sub, iconBg, iconColor, trend, delay = 0 }) => (
  <div className="card animate-slide-up" style={{ animationDelay: `${delay}ms` }}>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-slate-500 font-medium">{label}</p>
        <p className="text-3xl font-display text-slate-900 mt-1">{formatNumber(value)}</p>
        {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
      </div>
      <div className={`w-11 h-11 rounded-2xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
        <Icon size={21} className={iconColor} />
      </div>
    </div>
    {trend !== undefined && (
      <div className="mt-4 pt-4 border-t border-slate-50 flex items-center gap-1.5">
        <TrendingUp size={13} className="text-emerald-500" />
        <span className="text-xs text-emerald-600 font-medium">+{trend} this month</span>
      </div>
    )}
  </div>
)

// ── Custom Tooltip for bar chart ──────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold text-slate-700 mb-2">{label}</p>
      {payload.map(entry => (
        <p key={entry.name} className="flex items-center gap-2" style={{ color: entry.color }}>
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: entry.color }} />
          {entry.name}: <span className="font-semibold">{entry.value}</span>
        </p>
      ))}
    </div>
  )
}

const AdminDashboard = () => {
  const [data,    setData]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  const fetchDashboard = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminService.getDashboard()
      setData(res.data.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDashboard() }, [])

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" text="Loading dashboard…" /></div>
  if (error)   return (
    <div className="card flex items-center gap-3 border-red-200 bg-red-50 max-w-xl">
      <AlertCircle size={18} className="text-red-500" />
      <span className="text-sm text-red-700 flex-1">{error}</span>
      <button onClick={fetchDashboard} className="btn-secondary btn-sm flex items-center gap-1.5">
        <RefreshCw size={13} /> Retry
      </button>
    </div>
  )
  if (!data) return null

  const { stats, status_breakdown, monthly_trend, recent_applications, recent_users } = data

  // Bar chart data
  const barData = (monthly_trend || []).map(m => ({
    month    : m.month,
    Total    : m.total,
    Approved : m.approved,
    Rejected : m.rejected,
  }))

  // Pie chart data (filter out zeros)
  const pieData = (status_breakdown || []).filter(s => s.count > 0)

  return (
    <div className="space-y-8">

      {/* ── Top stat cards ─────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users}        label="Total Users"       value={stats.total_users}          iconBg="bg-brand-50"   iconColor="text-brand-600"   trend={stats.new_users_last_30_days}  delay={0}   />
        <StatCard icon={FileText}     label="Total Applications" value={stats.total_applications}  iconBg="bg-slate-100"  iconColor="text-slate-600"   trend={stats.apps_last_30_days}       delay={60}  />
        <StatCard icon={CheckCircle}  label="Approved"          value={stats.approved_count}        iconBg="bg-emerald-50" iconColor="text-emerald-600" sub="Credentialing complete"           delay={120} />
        <StatCard icon={Clock}        label="Pending Review"    value={stats.pending_count + stats.under_review_count}
                                                                                                    iconBg="bg-amber-50"   iconColor="text-amber-600"   sub={`${stats.pending_count} new · ${stats.under_review_count} in review`} delay={180} />
      </div>

      {/* ── Secondary stats row ─────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={XCircle}      label="Rejected"       value={stats.rejected_count}    iconBg="bg-red-50"    iconColor="text-red-500"    delay={0}   />
        <StatCard icon={PauseCircle}  label="On Hold"        value={stats.on_hold_count}     iconBg="bg-purple-50" iconColor="text-purple-500" delay={40}  />
        <StatCard icon={FileText}     label="Documents"      value={stats.total_documents}   iconBg="bg-sky-50"    iconColor="text-sky-600"    delay={80}  />
        <StatCard icon={MessageSquare} label="Open Tickets"  value={stats.open_tickets}      iconBg="bg-orange-50" iconColor="text-orange-500" delay={120} />
      </div>

      {/* ── Charts row ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Bar chart — monthly volume */}
        <div className="lg:col-span-2 card animate-slide-up" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-slate-800">Application Volume</h3>
              <p className="text-xs text-slate-400 mt-0.5">Monthly trend — last 6 months</p>
            </div>
            <BarChart3 size={18} className="text-slate-300" />
          </div>
          {barData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                <Bar dataKey="Total"    fill="#0c85ea" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="Approved" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="Rejected" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie chart — status breakdown */}
        <div className="card animate-slide-up" style={{ animationDelay: '240ms' }}>
          <h3 className="font-semibold text-slate-800 mb-1">Status Breakdown</h3>
          <p className="text-xs text-slate-400 mb-4">All applications by status</p>
          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-slate-400 text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData} cx="50%" cy="50%"
                  innerRadius={55} outerRadius={80}
                  paddingAngle={3} dataKey="count"
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip formatter={(val, name) => [val, name]} />
              </PieChart>
            </ResponsiveContainer>
          )}
          {/* Legend */}
          <div className="space-y-2 mt-2">
            {pieData.map(item => (
              <div key={item.status} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: item.color }} />
                  <span className="text-xs text-slate-600 capitalize">{item.status.replace('_', ' ')}</span>
                </div>
                <span className="text-xs font-semibold text-slate-700">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Recent data tables ─────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent applications */}
        <div className="card animate-slide-up" style={{ animationDelay: '280ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">Recent Applications</h3>
            <Link to="/admin/applications" className="text-xs text-brand-600 hover:text-brand-700 flex items-center gap-1 font-medium">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="space-y-3">
            {(recent_applications || []).length === 0
              ? <p className="text-sm text-slate-400 py-4 text-center">No applications yet</p>
              : recent_applications.map(app => (
                <Link key={app.id} to={`/admin/applications/${app.id}`}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors group -mx-1 px-1">
                  <div className="w-8 h-8 bg-brand-50 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText size={14} className="text-brand-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate group-hover:text-brand-600 transition-colors">
                      {app.provider_name}
                    </p>
                    <p className="text-xs text-slate-400">{app.specialty} · {timeAgo(app.submitted_at)}</p>
                  </div>
                  <StatusBadge status={app.status} showDot={false} />
                </Link>
              ))
            }
          </div>
        </div>

        {/* Recent users */}
        <div className="card animate-slide-up" style={{ animationDelay: '320ms' }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">New Users</h3>
            <Link to="/admin/users" className="text-xs text-brand-600 hover:text-brand-700 flex items-center gap-1 font-medium">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="space-y-3">
            {(recent_users || []).length === 0
              ? <p className="text-sm text-slate-400 py-4 text-center">No users yet</p>
              : recent_users.map(u => (
                <Link key={u.id} to={`/admin/users/${u.id}`}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors group -mx-1 px-1">
                  <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {u.full_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate group-hover:text-brand-600 transition-colors">
                      {u.full_name}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{u.email}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    u.role === 'admin' || u.role === 'super_admin'
                      ? 'bg-brand-50 text-brand-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}>
                    {u.role?.replace('_', ' ')}
                  </span>
                </Link>
              ))
            }
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard

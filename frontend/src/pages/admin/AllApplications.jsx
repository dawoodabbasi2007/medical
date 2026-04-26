/**
 * pages/admin/AllApplications.jsx
 */
import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, Filter, RefreshCw, AlertCircle, ChevronRight,
  FileText, MapPin, Calendar, Eye,
} from 'lucide-react'
import { adminService } from '../../services/apiServices'
import StatusBadge from '../../components/common/StatusBadge'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import { formatDate, timeAgo, getErrorMessage } from '../../utils/helpers'

const STATUS_FILTERS = [
  { value: '',             label: 'All'          },
  { value: 'pending',      label: 'Pending'      },
  { value: 'under_review', label: 'Under Review' },
  { value: 'approved',     label: 'Approved'     },
  { value: 'rejected',     label: 'Rejected'     },
  { value: 'on_hold',      label: 'On Hold'      },
]

const AllApplications = () => {
  const [applications, setApplications] = useState([])
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState('')
  const [search,       setSearch]       = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page,         setPage]         = useState(1)
  const [totalPages,   setTotalPages]   = useState(1)
  const [total,        setTotal]        = useState(0)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminService.getAllApplications({
        page, limit: 15,
        ...(statusFilter && { status: statusFilter }),
        ...(search.trim() && { search: search.trim() }),
      })
      setApplications(res.data.data || [])
      setTotalPages(res.data.pagination?.totalPages || 1)
      setTotal(res.data.pagination?.total || 0)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, search])

  useEffect(() => { fetch() }, [page, statusFilter])

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); fetch() }, 400)
    return () => clearTimeout(t)
  }, [search])

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-slate-900">All Applications</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {loading ? 'Loading…' : `${total} total application${total !== 1 ? 's' : ''}`}
          </p>
        </div>
        <button onClick={fetch} className="btn-secondary btn-sm flex items-center gap-1.5 self-start">
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, email, or NPI…" className="input pl-10 w-full" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_FILTERS.map(({ value, label }) => (
            <button key={value} onClick={() => { setStatusFilter(value); setPage(1) }}
              className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all
                ${statusFilter === value
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" text="Loading applications…" /></div>
      ) : error ? (
        <div className="card flex items-center gap-3 border-red-200 bg-red-50">
          <AlertCircle size={18} className="text-red-500" />
          <span className="text-sm text-red-700 flex-1">{error}</span>
          <button onClick={fetch} className="btn-secondary btn-sm flex items-center gap-1.5">
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      ) : applications.length === 0 ? (
        <div className="card text-center py-14">
          <FileText size={32} className="text-slate-300 mx-auto mb-3" />
          <p className="font-semibold text-slate-600">No applications found</p>
          <p className="text-slate-400 text-sm mt-1">
            {statusFilter || search ? 'Try adjusting your filters' : 'Applications will appear here once submitted'}
          </p>
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Specialty</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Docs</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {applications.map(app => (
                  <tr key={app.id} className="group">
                    <td>
                      <div>
                        <p className="font-medium text-slate-800">{app.provider_name}</p>
                        <p className="text-xs text-slate-400">{app.users?.email}</p>
                      </div>
                    </td>
                    <td>
                      <span className="text-sm text-slate-600">{app.specialty}</span>
                      {app.facility_city && (
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin size={10} /> {app.facility_city}, {app.facility_state}
                        </p>
                      )}
                    </td>
                    <td><span className="text-xs capitalize text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">{app.application_type}</span></td>
                    <td><StatusBadge status={app.status} /></td>
                    <td>
                      <div>
                        <p className="text-sm text-slate-600">{formatDate(app.submitted_at)}</p>
                        <p className="text-xs text-slate-400">{timeAgo(app.submitted_at)}</p>
                      </div>
                    </td>
                    <td><span className="text-sm text-slate-500">{app.document_count || 0}</span></td>
                    <td>
                      <Link to={`/admin/applications/${app.id}`}
                        className="flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                        Review <Eye size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50">
              <p className="text-xs text-slate-500">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
                  className="btn-secondary btn-sm disabled:opacity-40">← Prev</button>
                <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages}
                  className="btn-secondary btn-sm disabled:opacity-40">Next →</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default AllApplications

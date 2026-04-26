/**
 * pages/admin/UserManagement.jsx
 */
import React, { useEffect, useState, useCallback } from 'react'
import {
  Search, RefreshCw, AlertCircle, Shield, UserCheck,
  UserX, ChevronDown, Users,
} from 'lucide-react'
import { adminService } from '../../services/apiServices'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Modal from '../../components/common/Modal'
import { formatDate, timeAgo, getErrorMessage, getInitials } from '../../utils/helpers'
import { ROLES } from '../../utils/constants'
import toast from 'react-hot-toast'

const ROLE_COLORS = {
  user        : 'bg-slate-100 text-slate-600',
  admin       : 'bg-brand-50 text-brand-700',
  super_admin : 'bg-purple-50 text-purple-700',
}

const UserManagement = () => {
  const [users,      setUsers]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState('')
  const [search,     setSearch]     = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [page,       setPage]       = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total,      setTotal]      = useState(0)

  // Role change modal
  const [roleModal,  setRoleModal]  = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [newRole,    setNewRole]    = useState('')
  const [saving,     setSaving]     = useState(false)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminService.getAllUsers({
        page, limit: 15,
        ...(roleFilter && { role: roleFilter }),
        ...(search.trim() && { search: search.trim() }),
      })
      setUsers(res.data.data || [])
      setTotalPages(res.data.pagination?.totalPages || 1)
      setTotal(res.data.pagination?.total || 0)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [page, roleFilter, search])

  useEffect(() => { fetch() }, [page, roleFilter])
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); fetch() }, 400)
    return () => clearTimeout(t)
  }, [search])

  const openRoleModal = (user) => {
    setSelectedUser(user)
    setNewRole(user.role)
    setRoleModal(true)
  }

  const handleRoleUpdate = async () => {
    setSaving(true)
    try {
      await adminService.updateUserRole(selectedUser.id, newRole)
      toast.success(`${selectedUser.full_name}'s role updated to "${newRole}".`)
      setRoleModal(false)
      fetch()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (user) => {
    try {
      await adminService.toggleActive(user.id)
      toast.success(`${user.full_name} ${user.is_active ? 'deactivated' : 'activated'}.`)
      fetch()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-slate-900">User Management</h2>
          <p className="text-slate-500 text-sm mt-0.5">
            {loading ? 'Loading…' : `${total} total user${total !== 1 ? 's' : ''}`}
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
            placeholder="Search by name, email, or organization…" className="input pl-10 w-full" />
        </div>
        <div className="flex gap-2">
          {[
            { value: '',             label: 'All Roles' },
            { value: 'user',         label: 'Users'     },
            { value: 'admin',        label: 'Admins'    },
            { value: 'super_admin',  label: 'Super'     },
          ].map(({ value, label }) => (
            <button key={value} onClick={() => { setRoleFilter(value); setPage(1) }}
              className={`flex-shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all
                ${roleFilter === value
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" text="Loading users…" /></div>
      ) : error ? (
        <div className="card flex items-center gap-3 border-red-200 bg-red-50">
          <AlertCircle size={18} className="text-red-500" />
          <span className="text-sm text-red-700 flex-1">{error}</span>
          <button onClick={fetch} className="btn-secondary btn-sm"><RefreshCw size={13} /></button>
        </div>
      ) : users.length === 0 ? (
        <div className="card text-center py-14">
          <Users size={32} className="text-slate-300 mx-auto mb-3" />
          <p className="font-semibold text-slate-600">No users found</p>
        </div>
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Organization</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className={`group ${!u.is_active ? 'opacity-60' : ''}`}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {getInitials(u.full_name || u.email)}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800 text-sm">{u.full_name}</p>
                          <p className="text-xs text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="text-sm text-slate-600">{u.organization || '—'}</span></td>
                    <td>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${ROLE_COLORS[u.role] || 'bg-slate-100 text-slate-600'}`}>
                        {u.role?.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                      }`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td><span className="text-xs text-slate-500">{u.last_login ? timeAgo(u.last_login) : 'Never'}</span></td>
                    <td><span className="text-xs text-slate-500">{formatDate(u.created_at)}</span></td>
                    <td>
                      <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openRoleModal(u)}
                          className="p-1.5 rounded-lg hover:bg-brand-50 text-slate-400 hover:text-brand-600 transition-all"
                          title="Change role">
                          <Shield size={14} />
                        </button>
                        <button onClick={() => handleToggleActive(u)}
                          className={`p-1.5 rounded-lg transition-all ${
                            u.is_active
                              ? 'hover:bg-red-50 text-slate-400 hover:text-red-500'
                              : 'hover:bg-emerald-50 text-slate-400 hover:text-emerald-600'
                          }`}
                          title={u.is_active ? 'Deactivate' : 'Activate'}>
                          {u.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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

      {/* Role change modal */}
      <Modal isOpen={roleModal} onClose={() => setRoleModal(false)} title="Change User Role" size="sm"
        footer={<>
          <button onClick={() => setRoleModal(false)} className="btn-secondary btn-sm">Cancel</button>
          <button onClick={handleRoleUpdate} disabled={saving || newRole === selectedUser?.role}
            className="btn-primary btn-sm disabled:opacity-50">
            {saving ? 'Saving…' : 'Save Role'}
          </button>
        </>}>
        {selectedUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
              <div className="w-9 h-9 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-bold">
                {getInitials(selectedUser.full_name)}
              </div>
              <div>
                <p className="font-medium text-slate-800 text-sm">{selectedUser.full_name}</p>
                <p className="text-xs text-slate-400">{selectedUser.email}</p>
              </div>
            </div>
            <div>
              <label className="label">Select Role</label>
              <select value={newRole} onChange={e => setNewRole(e.target.value)} className="input">
                <option value="user">User — Standard access</option>
                <option value="admin">Admin — Manage applications and users</option>
                <option value="super_admin">Super Admin — Full system access</option>
              </select>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default UserManagement

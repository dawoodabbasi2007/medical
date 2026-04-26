/**
 * pages/admin/ApplicationReview.jsx
 */
import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, FileText, User, Building, Download, Eye,
  CheckCircle, XCircle, Clock, AlertCircle, RefreshCw,
  Shield, ImageIcon,
} from 'lucide-react'
import { adminService, documentService } from '../../services/apiServices'
import StatusBadge from '../../components/common/StatusBadge'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import Modal from '../../components/common/Modal'
import { formatDate, formatDateTime, formatFileSize, getErrorMessage } from '../../utils/helpers'
import { DOCUMENT_TYPES } from '../../utils/constants'
import toast from 'react-hot-toast'

const STATUS_ACTIONS = [
  { status: 'under_review', label: 'Mark Under Review', icon: Clock,        color: 'bg-blue-500 hover:bg-blue-600'    },
  { status: 'approved',     label: 'Approve',            icon: CheckCircle,  color: 'bg-emerald-500 hover:bg-emerald-600' },
  { status: 'on_hold',      label: 'Put On Hold',        icon: AlertCircle,  color: 'bg-purple-500 hover:bg-purple-600' },
  { status: 'rejected',     label: 'Reject',             icon: XCircle,      color: 'bg-red-500 hover:bg-red-600'      },
]

const ApplicationReview = () => {
  const { id }   = useParams()
  const navigate = useNavigate()
  const [app, setApp]             = useState(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState('')
  const [statusModal, setStatusModal] = useState(false)
  const [targetStatus, setTargetStatus] = useState('')
  const [adminNotes, setAdminNotes]   = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [updating, setUpdating]   = useState(false)

  const fetchApp = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await adminService.getApplicationDetail(id)
      setApp(res.data.data.application)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchApp() }, [id])

  const openStatusModal = (status) => {
    setTargetStatus(status)
    setAdminNotes(app?.admin_notes || '')
    setRejectReason(app?.rejection_reason || '')
    setStatusModal(true)
  }

  const handleStatusUpdate = async () => {
    setUpdating(true)
    try {
      await adminService.updateStatus(id, {
        status          : targetStatus,
        admin_notes     : adminNotes || null,
        rejection_reason: targetStatus === 'rejected' ? rejectReason : null,
      })
      toast.success(`Application status updated to "${targetStatus}".`)
      setStatusModal(false)
      fetchApp()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setUpdating(false)
    }
  }

  const handleVerifyDoc = async (docId, current) => {
    try {
      await adminService.verifyDocument(docId, { is_verified: !current })
      toast.success(`Document ${!current ? 'verified' : 'unverified'}.`)
      fetchApp()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const handleViewDoc = async (docId) => {
    try {
      const res = await documentService.getSignedUrl(docId)
      window.open(res.data.data.url, '_blank', 'noopener,noreferrer')
    } catch { toast.error('Could not open document.') }
  }

  const handleDownloadDoc = async (docId, fileName) => {
    try {
      const res = await documentService.getDownloadUrl(docId)
      const a   = document.createElement('a')
      a.href = res.data.data.url; a.download = fileName; a.click()
    } catch { toast.error('Could not download document.') }
  }

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" text="Loading application…" /></div>
  if (error)   return (
    <div className="card flex items-center gap-3 border-red-200 bg-red-50 max-w-xl">
      <AlertCircle size={18} className="text-red-500" />
      <span className="text-sm text-red-700 flex-1">{error}</span>
      <button onClick={fetchApp} className="btn-secondary btn-sm"><RefreshCw size={13} /></button>
    </div>
  )
  if (!app) return null

  return (
    <div className="max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <button onClick={() => navigate('/admin/applications')}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-4 transition-colors">
          <ArrowLeft size={15} /> Back to Applications
        </button>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display text-2xl text-slate-900">{app.provider_name}</h2>
            <p className="text-slate-500 text-sm mt-1">{app.specialty} · Submitted {formatDate(app.submitted_at)}</p>
          </div>
          <StatusBadge status={app.status} />
        </div>
      </div>

      {/* Status actions */}
      <div className="card">
        <h3 className="font-semibold text-slate-800 mb-4">Update Status</h3>
        <div className="flex flex-wrap gap-2">
          {STATUS_ACTIONS.filter(a => a.status !== app.status).map(({ status, label, icon: Icon, color }) => (
            <button key={status} onClick={() => openStatusModal(status)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-white text-sm font-medium transition-all ${color}`}>
              <Icon size={15} /> {label}
            </button>
          ))}
          {STATUS_ACTIONS.find(a => a.status === app.status) && (
            <span className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-500 text-sm">
              Current: <strong className="capitalize">{app.status.replace('_', ' ')}</strong>
            </span>
          )}
        </div>
        {app.admin_notes && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Admin Notes</p>
            <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3">{app.admin_notes}</p>
          </div>
        )}
        {app.rejection_reason && (
          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Rejection Reason</p>
            <p className="text-sm text-red-700 bg-red-50 rounded-xl p-3">{app.rejection_reason}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Provider info */}
        <div className="card">
          <div className="flex items-center gap-2.5 mb-4">
            <User size={16} className="text-slate-400" />
            <h3 className="font-semibold text-slate-800">Provider Information</h3>
          </div>
          <div className="space-y-2.5">
            {[
              ['Name',      app.provider_name],
              ['Email',     app.provider_email],
              ['Phone',     app.provider_phone  || '—'],
              ['Specialty', app.specialty],
              ['NPI',       app.npi_number       || '—'],
              ['DEA',       app.dea_number       || '—'],
              ['Type',      app.application_type],
              ['Reviewed',  app.reviewed_at ? formatDate(app.reviewed_at) : '—'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-start gap-3">
                <span className="text-xs text-slate-500 w-24 flex-shrink-0 pt-0.5">{k}</span>
                <span className="text-sm text-slate-800 font-medium capitalize">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Submitting user + facility */}
        <div className="space-y-4">
          {/* Submitting user */}
          <div className="card">
            <div className="flex items-center gap-2.5 mb-4">
              <Shield size={16} className="text-slate-400" />
              <h3 className="font-semibold text-slate-800">Account Owner</h3>
            </div>
            <div className="space-y-2">
              {[
                ['Full Name',   app.users?.full_name    || '—'],
                ['Email',       app.users?.email        || '—'],
                ['Phone',       app.users?.phone        || '—'],
                ['Org',         app.users?.organization || '—'],
                ['Member Since',formatDate(app.users?.created_at)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start gap-3">
                  <span className="text-xs text-slate-500 w-24 flex-shrink-0 pt-0.5">{k}</span>
                  <span className="text-sm text-slate-800 font-medium">{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Facility */}
          {app.facility_name && (
            <div className="card">
              <div className="flex items-center gap-2.5 mb-3">
                <Building size={16} className="text-slate-400" />
                <h3 className="font-semibold text-slate-800">Facility</h3>
              </div>
              <p className="font-medium text-slate-800 text-sm">{app.facility_name}</p>
              <p className="text-xs text-slate-500 mt-1">
                {[app.facility_address, app.facility_city, app.facility_state, app.facility_zip].filter(Boolean).join(', ')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Education details */}
      {app.details && Object.values(app.details).some(Boolean) && (
        <div className="card">
          <h3 className="font-semibold text-slate-800 mb-4">Education & Training</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
            {[
              ['Medical School',    app.details.medical_school],
              ['Graduation Year',   app.details.graduation_year],
              ['Residency',         app.details.residency],
              ['Years Experience',  app.details.years_experience && `${app.details.years_experience} years`],
              ['Board Certs',       Array.isArray(app.details.board_certifications)
                ? app.details.board_certifications.join(', ')
                : app.details.board_certifications],
            ].filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="flex items-start gap-3">
                <span className="text-xs text-slate-500 w-28 flex-shrink-0 pt-0.5">{k}</span>
                <span className="text-sm text-slate-800 font-medium">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Documents */}
      <div className="card">
        <h3 className="font-semibold text-slate-800 mb-4">
          Documents <span className="text-slate-400 font-normal text-sm ml-1">({app.documents?.length || 0})</span>
        </h3>
        {!app.documents?.length ? (
          <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl">
            <FileText size={24} className="text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">No documents uploaded</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {app.documents.map(doc => (
              <div key={doc.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 group">
                <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center flex-shrink-0">
                  {doc.mime_type === 'application/pdf'
                    ? <FileText size={15} className="text-red-500" />
                    : <ImageIcon size={15} className="text-blue-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-slate-800 truncate">{doc.file_name}</p>
                    {doc.is_verified && (
                      <span className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle size={10} /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    {DOCUMENT_TYPES.find(d => d.value === doc.file_type)?.label || doc.file_type}
                    {doc.file_size && ` · ${formatFileSize(doc.file_size)}`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => handleViewDoc(doc.id)}
                    className="p-1.5 rounded-lg hover:bg-white text-slate-500 hover:text-brand-600 transition-all" title="View">
                    <Eye size={14} />
                  </button>
                  <button onClick={() => handleDownloadDoc(doc.id, doc.file_name)}
                    className="p-1.5 rounded-lg hover:bg-white text-slate-500 hover:text-brand-600 transition-all" title="Download">
                    <Download size={14} />
                  </button>
                  <button
                    onClick={() => handleVerifyDoc(doc.id, doc.is_verified)}
                    className={`p-1.5 rounded-lg text-xs font-medium transition-all ${
                      doc.is_verified
                        ? 'text-emerald-600 hover:bg-red-50 hover:text-red-500'
                        : 'text-slate-400 hover:bg-emerald-50 hover:text-emerald-600'
                    }`}
                    title={doc.is_verified ? 'Unverify' : 'Verify'}
                  >
                    <Shield size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status update modal */}
      <Modal
        isOpen={statusModal}
        onClose={() => setStatusModal(false)}
        title={`Update Status: ${targetStatus?.replace('_', ' ')}`}
        size="md"
        footer={
          <>
            <button onClick={() => setStatusModal(false)} className="btn-secondary btn-sm">Cancel</button>
            <button onClick={handleStatusUpdate} disabled={updating}
              className={`btn btn-sm text-white ${
                targetStatus === 'approved' ? 'bg-emerald-500 hover:bg-emerald-600' :
                targetStatus === 'rejected' ? 'bg-red-500 hover:bg-red-600'         :
                'bg-brand-600 hover:bg-brand-700'
              }`}>
              {updating ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Confirm'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Admin Notes <span className="text-slate-400 font-normal text-xs">(optional)</span></label>
            <textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} rows={3}
              className="input resize-none" placeholder="Internal notes visible to the provider…" />
          </div>
          {targetStatus === 'rejected' && (
            <div>
              <label className="label">Rejection Reason <span className="text-red-400">*</span></label>
              <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={3}
                className="input resize-none" placeholder="Explain why the application was rejected…" />
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}

export default ApplicationReview

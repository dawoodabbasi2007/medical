import React from 'react'

const styles = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  under_review: 'bg-blue-50 text-blue-700 ring-blue-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
  on_hold: 'bg-purple-50 text-purple-700 ring-purple-200',
}

export default function StatusBadge({ status = 'pending' }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${styles[status] || 'bg-slate-50 text-slate-700 ring-slate-200'}`}>{status.replace('_', ' ')}</span>
}

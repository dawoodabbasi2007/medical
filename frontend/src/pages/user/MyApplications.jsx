import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { applicationService } from '../../services/apiServices'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import StatusBadge from '../../components/common/StatusBadge'
import { formatDate, getErrorMessage } from '../../utils/helpers'

export default function MyApplications() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => { (async()=>{ try{ const res=await applicationService.getAll(); setItems(res.data?.data || []) } catch(err){ setError(getErrorMessage(err)) } finally { setLoading(false) } })() }, [])
  if (loading) return <LoadingSpinner />
  return <div className="space-y-4"><h1 className="text-2xl font-semibold text-slate-900">My applications</h1>{error && <div className="text-red-600">{error}</div>}<div className="grid gap-4">{items.map(item => <Link key={item.id} to={`/dashboard/applications/${item.id}`} className="rounded-2xl bg-white p-5 shadow-card"><div className="flex items-center justify-between"><div><div className="font-semibold">{item.provider_name}</div><div className="text-sm text-slate-500">{formatDate(item.submitted_at)}</div></div><StatusBadge status={item.status}/></div></Link>)}</div></div>
}

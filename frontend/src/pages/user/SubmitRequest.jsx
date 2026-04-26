import React, { useState } from 'react'
import { applicationService } from '../../services/apiServices'
import { getErrorMessage } from '../../utils/helpers'

export default function SubmitRequest() {
  const [form, setForm] = useState({ provider_name: '', provider_email: '', provider_phone: '', specialty: '' })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const submit = async (e) => { e.preventDefault(); setError(''); setMsg(''); try { await applicationService.create(form); setMsg('Application submitted successfully.') } catch (err) { setError(getErrorMessage(err)) } }
  return <form onSubmit={submit} className="max-w-2xl rounded-3xl bg-white p-6 shadow-card"><h1 className="text-2xl font-semibold">Submit request</h1>{error && <div className="mt-4 text-red-600">{error}</div>}{msg && <div className="mt-4 text-emerald-600">{msg}</div>}<div className="mt-6 grid gap-4 md:grid-cols-2"><input className="rounded-xl border p-3" placeholder="Provider name" value={form.provider_name} onChange={e=>setForm({...form, provider_name:e.target.value})}/><input className="rounded-xl border p-3" placeholder="Provider email" value={form.provider_email} onChange={e=>setForm({...form, provider_email:e.target.value})}/><input className="rounded-xl border p-3" placeholder="Phone" value={form.provider_phone} onChange={e=>setForm({...form, provider_phone:e.target.value})}/><input className="rounded-xl border p-3" placeholder="Specialty" value={form.specialty} onChange={e=>setForm({...form, specialty:e.target.value})}/></div><button className="mt-6 rounded-xl bg-brand-600 px-4 py-3 text-white">Submit</button></form>
}

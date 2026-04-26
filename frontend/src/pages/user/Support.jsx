import React, { useState } from 'react'
import { supportService } from '../../services/apiServices'
import { getErrorMessage } from '../../utils/helpers'

export default function Support() {
  const [form, setForm] = useState({ sender_name: '', sender_email: '', subject: '', message: '' })
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const submit = async (e) => { e.preventDefault(); try { await supportService.submit(form); setResult('Message sent.') } catch (err) { setError(getErrorMessage(err)) } }
  return <form onSubmit={submit} className="max-w-2xl rounded-3xl bg-white p-6 shadow-card"><h1 className="text-2xl font-semibold">Support</h1>{error && <div className="mt-4 text-red-600">{error}</div>}{result && <div className="mt-4 text-emerald-600">{result}</div>}<div className="mt-6 grid gap-4"><input className="rounded-xl border p-3" placeholder="Name" value={form.sender_name} onChange={e=>setForm({...form, sender_name:e.target.value})}/><input className="rounded-xl border p-3" placeholder="Email" value={form.sender_email} onChange={e=>setForm({...form, sender_email:e.target.value})}/><input className="rounded-xl border p-3" placeholder="Subject" value={form.subject} onChange={e=>setForm({...form, subject:e.target.value})}/><textarea className="rounded-xl border p-3" placeholder="Message" rows="6" value={form.message} onChange={e=>setForm({...form, message:e.target.value})}/></div><button className="mt-6 rounded-xl bg-brand-600 px-4 py-3 text-white">Send</button></form>
}

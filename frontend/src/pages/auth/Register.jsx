import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/helpers'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault(); setLoading(true); setError('')
    try { await register(form); navigate('/dashboard') } catch (err) { setError(getErrorMessage(err)) } finally { setLoading(false) }
  }

  return <AuthShell title="Create account" onSubmit={submit} loading={loading} error={error} form={form} setForm={setForm} footer={<Link to="/login" className="text-brand-700">Already have an account?</Link>} />
}

function AuthShell({ title, onSubmit, loading, error, form, setForm, footer }) {
  const Field = ({ name, type='text', placeholder }) => <input className="rounded-xl border border-slate-200 px-4 py-3" type={type} placeholder={placeholder} value={form[name]} onChange={(e)=>setForm({...form,[name]:e.target.value})} />
  return <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4"><form onSubmit={onSubmit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-card"><h1 className="text-3xl font-bold text-slate-900">{title}</h1>{error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}<div className="mt-6 space-y-4"><Field name="full_name" placeholder="Full name" /><Field name="email" type="email" placeholder="Email" /><Field name="password" type="password" placeholder="Password" /><Field name="phone" placeholder="Phone" /></div><button disabled={loading} className="mt-6 w-full rounded-xl bg-brand-600 px-4 py-3 text-white">{loading ? 'Creating…' : 'Create account'}</button><div className="mt-4 text-sm text-slate-600">{footer}</div></form></div>
}

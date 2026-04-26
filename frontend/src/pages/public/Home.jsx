import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, FileText, Users } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">Quad Solutions</span>
            <h1 className="mt-4 text-5xl font-bold tracking-tight text-slate-900">Credentialing workflow, simplified.</h1>
            <p className="mt-4 text-lg text-slate-600">Manage provider applications, documents, support tickets, and admin review in one place.</p>
            <div className="mt-8 flex gap-3">
              <Link to="/register" className="rounded-xl bg-brand-600 px-5 py-3 font-medium text-white">Get started</Link>
              <Link to="/login" className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-medium text-slate-700">Sign in</Link>
            </div>
          </div>
          <div className="grid gap-4">
            {[
              ['Secure access', ShieldCheck],
              ['Fast submissions', FileText],
              ['Admin management', Users],
            ].map(([label, Icon]) => (
              <div key={label} className="rounded-3xl bg-white p-5 shadow-card">
                <div className="flex items-center gap-3">
                  <Icon className="text-brand-600" />
                  <div className="font-semibold text-slate-900">{label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

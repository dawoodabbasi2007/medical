import React from 'react'

export default function LoadingSpinner({ size = 'md', text = 'Loading…' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' }
  return (
    <div className="flex items-center justify-center gap-3 py-8 text-slate-500">
      <div className={`${sizes[size]} animate-spin rounded-full border-2 border-slate-300 border-t-brand-600`} />
      <span className="text-sm">{text}</span>
    </div>
  )
}

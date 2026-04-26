import React, { useState } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [name, setName] = useState(user?.full_name || '')
  return <div className="max-w-xl rounded-3xl bg-white p-6 shadow-card"><h1 className="text-2xl font-semibold">Profile</h1><input className="mt-4 w-full rounded-xl border p-3" value={name} onChange={e=>setName(e.target.value)} /><button className="mt-4 rounded-xl bg-brand-600 px-4 py-3 text-white" onClick={()=>updateUser({ full_name: name })}>Save</button></div>
}

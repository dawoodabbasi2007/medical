import React from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LayoutDashboard, FolderOpen, FileText, Users, MessageSquare, Activity, PenSquare } from 'lucide-react'

const linkClass = ({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`

export default function Sidebar() {
  const { isAdmin } = useAuth()
  return (
    <aside className="flex h-full w-72 flex-col bg-slate-950 text-white">
      <div className="border-b border-white/10 p-6">
        <div className="text-xl font-semibold">Quad Solutions</div>
        <div className="text-xs text-slate-400">Panel</div>
      </div>
      <nav className="flex-1 space-y-1 p-4">
        <NavLink to="/dashboard" className={linkClass}><LayoutDashboard size={18}/>Dashboard</NavLink>
        <NavLink to="/dashboard/applications" className={linkClass}><FolderOpen size={18}/>Applications</NavLink>
        <NavLink to="/dashboard/submit" className={linkClass}><FileText size={18}/>Submit Request</NavLink>
        <NavLink to="/dashboard/support" className={linkClass}><MessageSquare size={18}/>Support</NavLink>
        <NavLink to="/dashboard/profile" className={linkClass}><PenSquare size={18}/>Profile</NavLink>
        {isAdmin && <>
          <div className="my-4 border-t border-white/10" />
          <NavLink to="/admin" className={linkClass}><LayoutDashboard size={18}/>Admin Dashboard</NavLink>
          <NavLink to="/admin/applications" className={linkClass}><FolderOpen size={18}/>All Applications</NavLink>
          <NavLink to="/admin/users" className={linkClass}><Users size={18}/>Users</NavLink>
          <NavLink to="/admin/support" className={linkClass}><MessageSquare size={18}/>Tickets</NavLink>
          <NavLink to="/admin/activity" className={linkClass}><Activity size={18}/>Activity</NavLink>
        </>}
      </nav>
    </aside>
  )
}

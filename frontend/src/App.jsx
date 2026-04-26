/**
 * App.jsx — Root component
 * Sets up React Router v6 with:
 *   - Public routes (Home, About, Services, Contact)
 *   - Auth routes (Login, Register)
 *   - Protected user routes (Dashboard, Applications, Support, Profile)
 *   - Protected admin routes (Dashboard, Applications, Users, Support, Activity)
 */
import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/common/ProtectedRoute'
import DashboardLayout from './components/layout/DashboardLayout'
import LoadingSpinner from './components/common/LoadingSpinner'

// ── Lazy-loaded pages for code splitting ─────────────────────

// Public
import Home from './pages/public/Home'
import { About, Services, Contact } from './pages/public/PublicPages'

// Auth
import Login    from './pages/auth/Login'
import Register from './pages/auth/Register'

// User
import UserDashboard      from './pages/user/Dashboard'
import MyApplications     from './pages/user/MyApplications'
import SubmitRequest      from './pages/user/SubmitRequest'
import ApplicationDetail  from './pages/user/ApplicationDetail'
import Support            from './pages/user/Support'
import Profile            from './pages/user/Profile'

// Admin
import AdminDashboard     from './pages/admin/AdminDashboard'
import AllApplications    from './pages/admin/AllApplications'
import ApplicationReview  from './pages/admin/ApplicationReview'
import UserManagement     from './pages/admin/UserManagement'
import AdminSupport       from './pages/admin/AdminSupport'
import ActivityLog        from './pages/admin/ActivityLog'

// ── Fallback for Suspense ─────────────────────────────────────
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50">
    <LoadingSpinner size="lg" text="Loading…" />
  </div>
)

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>

          {/* ── Public routes ─────────────────────────────── */}
          <Route path="/"        element={<Home     />} />
          <Route path="/about"   element={<About    />} />
          <Route path="/services" element={<Services />} />
          <Route path="/contact" element={<Contact  />} />

          {/* ── Auth routes ───────────────────────────────── */}
          <Route path="/login"    element={<Login    />} />
          <Route path="/register" element={<Register />} />

          {/* ── User protected routes ─────────────────────── */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard"                        element={<UserDashboard     />} />
              <Route path="/dashboard/applications"           element={<MyApplications    />} />
              <Route path="/dashboard/applications/:id"       element={<ApplicationDetail />} />
              <Route path="/dashboard/submit"                 element={<SubmitRequest     />} />
              <Route path="/dashboard/support"                element={<Support           />} />
              <Route path="/dashboard/profile"                element={<Profile           />} />
            </Route>
          </Route>

          {/* ── Admin protected routes ────────────────────── */}
          <Route element={<ProtectedRoute adminOnly />}>
            <Route element={<DashboardLayout />}>
              <Route path="/admin"                            element={<AdminDashboard   />} />
              <Route path="/admin/applications"               element={<AllApplications  />} />
              <Route path="/admin/applications/:id"           element={<ApplicationReview />} />
              <Route path="/admin/users"                      element={<UserManagement   />} />
              <Route path="/admin/support"                    element={<AdminSupport     />} />
              <Route path="/admin/activity"                   element={<ActivityLog      />} />
            </Route>
          </Route>

          {/* ── Catch-all 404 redirect ─────────────────────── */}
          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </Suspense>
    </BrowserRouter>
  </AuthProvider>
)

export default App

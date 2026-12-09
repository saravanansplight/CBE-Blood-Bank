import { useEffect, useRef } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import { useAuth } from './context/AuthContext'

import Home from './pages/Home'
import Login from './pages/Login'
import DonorRegister from './pages/DonorRegister'
import RequesterRegister from './pages/RequesterRegister'

import DonorDashboard from './pages/donor/Dashboard'
import ActiveRequests from './pages/donor/ActiveRequests'
import MatchingRequests from './pages/donor/MatchingRequests'
import DonorNotifications from './pages/donor/Notifications'
import DonorProfile from './pages/donor/Profile'
import DonorRequestDetails from './pages/donor/RequestDetails'

import RequesterDashboard from './pages/requester/Dashboard'
import CreateRequest from './pages/requester/CreateRequest'
import MyRequests from './pages/requester/MyRequests'
import RequesterRequestDetails from './pages/requester/RequestDetails'
import RequesterNotifications from './pages/requester/Notifications'
import RequesterProfile from './pages/requester/Profile'

import AdminDashboard from './pages/admin/Dashboard'
import AdminDonors from './pages/admin/Donors'
import AdminRequests from './pages/admin/Requests'
import AdminLocations from './pages/admin/Locations'
import AdminAnalytics from './pages/admin/Analytics'

const AUTH_ENTRY_ROUTES = new Set(['/login', '/donor-register', '/requester-register'])

function HomeBackBridge() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const prevPathRef = useRef(null)

  useEffect(() => {
    const curr = location.pathname
    const prev = prevPathRef.current
    prevPathRef.current = curr

    // Ensure the browser's top-left Back button from unauthenticated auth screens returns to Home ('/')
    // instead of looping through protected redirects or getting stuck on direct/post-logout visits.
    if (user || !AUTH_ENTRY_ROUTES.has(curr)) return
    if (prev === '/' || location.state?.__homeAnchored) return
    if (prev && AUTH_ENTRY_ROUTES.has(prev)) return

    if (window.location.pathname === curr) {
      const currentState = window.history.state || { usr: null, key: 'home-anchor', idx: 0 }
      window.history.replaceState({ ...currentState, usr: { __homeAnchored: true } }, '', '/')
      navigate(curr + location.search, { state: { __homeAnchored: true } })
    }
  }, [location.pathname, location.search, location.state, user, navigate])

  return null
}

export default function App() {
  return (
    <>
      <HomeBackBridge />
      <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/donor-register" element={<DonorRegister />} />
      <Route path="/requester-register" element={<RequesterRegister />} />

      {/* DONOR */}
      <Route path="/donor" element={<ProtectedRoute role="donor" />}>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/donor/dashboard" replace />} />
          <Route path="dashboard" element={<DonorDashboard />} />
          <Route path="active-requests" element={<ActiveRequests />} />
          <Route path="matching-requests" element={<MatchingRequests />} />
          <Route path="notifications" element={<DonorNotifications />} />
          <Route path="profile" element={<DonorProfile />} />
          <Route path="request/:id" element={<DonorRequestDetails />} />
        </Route>
      </Route>

      {/* REQUESTER */}
      <Route path="/requester" element={<ProtectedRoute role="requester" />}>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/requester/dashboard" replace />} />
          <Route path="dashboard" element={<RequesterDashboard />} />
          <Route path="create-request" element={<CreateRequest />} />
          <Route path="my-requests" element={<MyRequests />} />
          <Route path="notifications" element={<RequesterNotifications />} />
          <Route path="profile" element={<RequesterProfile />} />
          <Route path="request/:id" element={<RequesterRequestDetails />} />
        </Route>
      </Route>

      {/* ADMIN */}
      <Route path="/admin" element={<ProtectedRoute role="admin" />}>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="donors" element={<AdminDonors />} />
          <Route path="requests" element={<AdminRequests />} />
          <Route path="locations" element={<AdminLocations />} />
          <Route path="analytics" element={<AdminAnalytics />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

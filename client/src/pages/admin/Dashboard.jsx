import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Shield, Users, UserCheck, ClipboardList, HeartHandshake, TrendingUp } from 'lucide-react'
import api from '../../api/client'
import { StatCard, Loader, BloodDropIcon, UrgencyDot } from '../../components/ui'
import useAutoRefresh from '../../utils/useAutoRefresh'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api('/admin/dashboard').then((d) => setStats(d.stats)).catch((e) => setError(e.message))
  }, [])

  useEffect(() => { load() }, [load])
  useAutoRefresh(load, 20000)

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!stats) return <Loader />

  return (
    <div className="animate-fade-in">
      <div className="card overflow-hidden mb-6">
        <div className="hero-grad hero-grid p-4 sm:p-6 text-white flex items-center gap-3 sm:gap-4">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold">Admin Control Center</h1>
            <p className="text-red-100 text-xs sm:text-sm">Monitor active users, donors, requesters, phone contacts &amp; blood requests across Coimbatore</p>
          </div>
        </div>
      </div>

      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Users &amp; Activity</h2>
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard label="Total Donors" value={stats.totalDonors} icon={<Users className="w-6 h-6 sm:w-7 sm:h-7" />} accent="red" to="/admin/donors?tab=donors" />
        <StatCard label="Active Users" value={stats.activeUsers ?? 0} icon={<UserCheck className="w-6 h-6 sm:w-7 sm:h-7" />} accent="green" to="/admin/donors?tab=active-users" />
        <StatCard label="Requesters" value={stats.totalRequesters ?? 0} icon={<ClipboardList className="w-6 h-6 sm:w-7 sm:h-7" />} accent="blue" to="/admin/donors?tab=requesters" />
        <StatCard label="Responses" value={stats.totalResponses} icon={<HeartHandshake className="w-6 h-6 sm:w-7 sm:h-7" />} accent="amber" to="/admin/requests?responded=true" />
      </div>

      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">Active Requests by Urgency</h2>
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard label="Active Requests" value={stats.totalActiveRequests} icon={<BloodDropIcon className="w-6 h-6 sm:w-7 sm:h-7 text-blue-600" />} accent="blue" to="/admin/requests?active=true" />
        <StatCard label="Normal" value={stats.normalRequests} icon={<UrgencyDot u="Normal" className="w-4 h-4" />} accent="green" to="/admin/requests?active=true&urgency=Normal" />
        <StatCard label="Urgent" value={stats.urgentRequests} icon={<UrgencyDot u="Urgent" className="w-4 h-4" />} accent="amber" to="/admin/requests?active=true&urgency=Urgent" />
        <StatCard label="Critical" value={stats.criticalRequests} icon={<UrgencyDot u="Critical" className="w-4 h-4" />} accent="red" to="/admin/requests?active=true&urgency=Critical" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Link to="/admin/donors" className="card card-hover p-6">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-3"><Users className="w-6 h-6" /></div>
          <h3 className="font-bold text-slate-800">Users &amp; Donor Management</h3>
          <p className="text-sm text-slate-500 mt-1">View active users, donors, and requesters with phone numbers, verification, and activation controls.</p>
        </Link>
        <Link to="/admin/requests" className="card card-hover p-6">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-3"><BloodDropIcon className="w-6 h-6 text-red-600" /></div>
          <h3 className="font-bold text-slate-800">Request Management</h3>
          <p className="text-sm text-slate-500 mt-1">Filter active, normal, urgent &amp; critical requests with requester and matched donor phone contacts.</p>
        </Link>
        <Link to="/admin/analytics" className="card card-hover p-6">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3"><TrendingUp className="w-6 h-6" /></div>
          <h3 className="font-bold text-slate-800">Analytics</h3>
          <p className="text-sm text-slate-500 mt-1">Requests by blood group, location and response insights.</p>
        </Link>
      </div>
    </div>
  )
}

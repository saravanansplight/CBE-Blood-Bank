import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Target, Bell, CheckCircle2, MapPin, Zap, User, Check } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { StatCard, BloodGroupSummary, BloodChip, AvailabilityBadge, BloodDropIcon } from '../../components/ui'

export default function DonorDashboard() {
  const { updateName } = useAuth()
  const [dash, setDash] = useState(null)
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api('/donors/dashboard'), api('/blood-requests/active/summary')])
      .then(([d, s]) => { setDash(d); setSummary(s); updateName(d.donor.fullName) })
      .catch((e) => setError(e.message))
  }, [updateName])

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!dash || !summary) return <div className="flex justify-center py-20"><div className="spinner" /></div>

  const d = dash.donor, s = dash.stats

  return (
    <div className="animate-fade-in">
      {/* Welcome banner */}
      <div className="card overflow-hidden mb-6">
        <div className="hero-grad hero-grid p-4 sm:p-6 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl sm:text-3xl font-extrabold shrink-0">{d.fullName.charAt(0).toUpperCase()}</div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold break-words">Welcome, {d.fullName}</h1>
                <p className="text-red-100 text-xs sm:text-sm">Your donor portal overview</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <BloodChip group={d.bloodGroup} />
              <span className={`badge ${d.isVerified ? 'badge-accepted' : 'badge-pending'}`}>
                {d.isVerified ? <><Check className="w-3 h-3" /> Verified</> : 'Pending'}
              </span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          <div className="p-3.5 sm:p-4 text-center"><div className="text-xs text-slate-400 uppercase">Blood Group</div><div className="font-bold text-slate-800 mt-1">{d.bloodGroup}</div></div>
          <div className="p-3.5 sm:p-4 text-center">
            <div className="text-xs text-slate-400 uppercase">Location</div>
            <div className="font-bold text-slate-800 mt-1 inline-flex items-center gap-1"><MapPin className="w-4 h-4 text-red-500 shrink-0" /> {d.locationName}</div>
          </div>
          <div className="p-3.5 sm:p-4 text-center"><div className="text-xs text-slate-400 uppercase">Availability</div><div className="mt-1"><AvailabilityBadge a={d.availabilityStatus} /></div></div>
        </div>
      </div>

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard label="Active Blood Requests" value={s.activeRequests} icon={<BloodDropIcon className="w-6 h-6 sm:w-7 sm:h-7 text-red-600" />} accent="red" to="/donor/active-requests" />
        <StatCard label="My Matching Requests" value={s.matchingRequests} icon={<Target className="w-6 h-6 sm:w-7 sm:h-7" />} accent="green" to="/donor/matching-requests" />
        <StatCard label="Unread Notifications" value={s.unreadCount} icon={<Bell className="w-6 h-6 sm:w-7 sm:h-7" />} accent="amber" to="/donor/notifications" />
        <StatCard label="Accepted Requests" value={s.acceptedCount} icon={<CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7" />} accent="blue" to="/donor/matching-requests" />
      </div>

      <div className="card p-4 sm:p-6 mb-6">
        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" /> Quick Actions
        </h3>
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          <Link to="/donor/active-requests" className="btn btn-outline">
            <BloodDropIcon className="w-4 h-4 text-red-600" />
            <span>Active Requests</span>
          </Link>
          <Link to="/donor/matching-requests" className="btn btn-success"><Target className="w-4 h-4" /> My Matches</Link>
          <Link to="/donor/notifications" className="btn btn-outline"><Bell className="w-4 h-4" /> Notifications</Link>
          <Link to="/donor/profile" className="btn btn-outline"><User className="w-4 h-4" /> My Profile</Link>
        </div>
      </div>

      <BloodGroupSummary byGroup={summary.byBloodGroup} total={summary.totalActive} />
    </div>
  )
}

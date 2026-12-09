import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, Megaphone, HeartHandshake, Plus, MapPin, Zap, User, Lightbulb } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { StatCard, Loader, BloodChip, UrgencyBadge, StatusBadge } from '../../components/ui'
import useAutoRefresh from '../../utils/useAutoRefresh'

export default function RequesterDashboard() {
  const { updateName } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api('/requesters/dashboard').then((d) => { setData(d); updateName(d.requester.fullName) }).catch((e) => setError(e.message))
  }, [updateName])

  useEffect(() => { load() }, [load])
  useAutoRefresh(load, 20000)

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!data) return <Loader />
  const s = data.stats

  return (
    <div className="animate-fade-in">
      <div className="card overflow-hidden mb-6">
        <div className="hero-grad hero-grid p-4 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white/20 flex items-center justify-center text-2xl sm:text-3xl font-extrabold shrink-0">{data.requester.fullName.charAt(0).toUpperCase()}</div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold break-words">Welcome, {data.requester.fullName}</h1>
              <p className="text-red-100 text-xs sm:text-sm">Raise and track emergency blood requests</p>
            </div>
          </div>
          <Link to="/requester/create-request" className="btn bg-white text-red-600 hover:bg-red-50 w-full sm:w-auto shrink-0">
            <Plus className="w-4 h-4" /> Create Blood Request
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
        <StatCard label="Total Requests" value={s.totalRequests} icon={<ClipboardList className="w-6 h-6 sm:w-7 sm:h-7" />} accent="blue" to="/requester/my-requests" />
        <StatCard label="Donors Notified" value={s.donorsNotified} icon={<Megaphone className="w-6 h-6 sm:w-7 sm:h-7" />} accent="amber" to="/requester/my-requests?filter=notified" />
        <StatCard label="Donors Responded" value={s.donorsResponded} icon={<HeartHandshake className="w-6 h-6 sm:w-7 sm:h-7" />} accent="green" to="/requester/my-requests?filter=responded" />
      </div>

      <div className="grid lg:grid-cols-3 gap-5 sm:gap-6">
        <div className="lg:col-span-2 card p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">Recent Requests</h3>
            <Link to="/requester/my-requests" className="text-sm text-red-600 font-semibold">View all →</Link>
          </div>
          <div className="space-y-3">
            {data.recent.length ? data.recent.map((r) => (
              <Link key={r._id} to={`/requester/request/${r._id}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 p-3.5 rounded-xl hover:bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3 min-w-0">
                  <BloodChip group={r.bloodGroup} size="sm" />
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 text-sm truncate">{r.requestId}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3 shrink-0" /> {r.locationName}</span>
                      <span>• {r.unitsRequired}u • {r.createdAgo}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap shrink-0"><UrgencyBadge u={r.urgency} /><StatusBadge s={r.status} /></div>
              </Link>
            )) : <p className="text-slate-400 text-sm py-6 text-center">No requests yet. Create your first blood request!</p>}
          </div>
        </div>
        <div className="card p-4 sm:p-6">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" /> Quick Actions
          </h3>
          <div className="space-y-2">
            <Link to="/requester/create-request" className="btn btn-primary w-full"><Plus className="w-4 h-4" /> Create Request</Link>
            <Link to="/requester/my-requests" className="btn btn-outline w-full"><ClipboardList className="w-4 h-4" /> My Requests</Link>
            <Link to="/requester/profile" className="btn btn-outline w-full"><User className="w-4 h-4" /> My Profile</Link>
          </div>
          <div className="mt-5 rounded-xl bg-blue-50 p-4 text-xs text-blue-700 flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span><b>How it works:</b> When you create a request, matching blood-group donors across Coimbatore are instantly notified and ranked by distance. Track their responses here.</span>
          </div>
        </div>
      </div>
    </div>
  )
}

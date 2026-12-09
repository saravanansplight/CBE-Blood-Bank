import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Target, Bell, CheckCircle2, MapPin, Zap, User, Check, Phone, ArrowRight, HeartHandshake } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { StatCard, BloodChip, AvailabilityBadge, BloodDropIcon, UrgencyBadge, StatusBadge } from '../../components/ui'
import useAutoRefresh from '../../utils/useAutoRefresh'

export default function DonorDashboard() {
  const { updateName } = useAuth()
  const [dash, setDash] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api('/donors/dashboard')
      .then((d) => {
        setDash(d)
        updateName(d.donor.fullName)
      })
      .catch((e) => setError(e.message))
  }, [updateName])

  useEffect(() => { load() }, [load])
  useAutoRefresh(load, 20000)

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!dash) return <div className="flex justify-center py-20"><div className="spinner" /></div>

  const d = dash.donor
  const s = dash.stats
  const matchingList = dash.matchingList || []
  const acceptedList = dash.acceptedList || []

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
                <p className="text-red-100 text-xs sm:text-sm">Your {d.bloodGroup} donor portal overview</p>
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
        <StatCard label={`Active ${d.bloodGroup} Requests`} value={s.matchingRequests} icon={<BloodDropIcon className="w-6 h-6 sm:w-7 sm:h-7 text-red-600" />} accent="red" to="/donor/matching-requests" />
        <StatCard label="Accepted Requests" value={s.acceptedCount} icon={<CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7" />} accent="green" to="/donor/matching-requests?filter=accepted" />
        <StatCard label="Fulfilled Donations" value={s.fulfilledAcceptedCount ?? 0} icon={<HeartHandshake className="w-6 h-6 sm:w-7 sm:h-7" />} accent="blue" to="/donor/matching-requests?filter=accepted" />
        <StatCard label="Unread Notifications" value={s.unreadCount} icon={<Bell className="w-6 h-6 sm:w-7 sm:h-7" />} accent="amber" to="/donor/notifications" />
      </div>

      <div className="card p-4 sm:p-6 mb-6">
        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-500" /> Quick Actions
        </h3>
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          <Link to="/donor/matching-requests" className="btn btn-success">
            <Target className="w-4 h-4" />
            <span>{d.bloodGroup} Requests</span>
          </Link>
          <Link to="/donor/matching-requests?filter=accepted" className="btn btn-outline">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Accepted ({s.acceptedCount})</span>
          </Link>
          <Link to="/donor/notifications" className="btn btn-outline"><Bell className="w-4 h-4" /> Notifications</Link>
          <Link to="/donor/profile" className="btn btn-outline"><User className="w-4 h-4" /> My Profile</Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
              <BloodDropIcon className="w-4 h-4 text-red-600 shrink-0" />
              <span>Active {d.bloodGroup} Requests</span>
            </h3>
            <Link to="/donor/matching-requests" className="text-xs sm:text-sm text-red-600 font-semibold inline-flex items-center gap-1 shrink-0">
              <span>View all</span> <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {matchingList.length ? (
            <div className="space-y-3">
              {matchingList.map((r) => (
                <Link key={r._id} to={`/donor/request/${r._id}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-slate-100 hover:border-red-200 hover:bg-slate-50 transition-all">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 text-sm break-words">{r.hospitalName}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap mt-0.5">
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {r.locationName}</span>
                      <span>• {r.unitsRequired}u • {r.createdAgo}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <UrgencyBadge u={r.urgency} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm py-8 text-center">No active {d.bloodGroup} blood requests right now.</p>
          )}
        </div>

        <div className="card p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Accepted {d.bloodGroup} Requesters</span>
            </h3>
            <Link to="/donor/matching-requests?filter=accepted" className="text-xs sm:text-sm text-red-600 font-semibold inline-flex items-center gap-1 shrink-0">
              <span>View all</span> <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {acceptedList.length ? (
            <div className="space-y-3">
              {acceptedList.map((r) => (
                <div key={r._id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-800 text-sm">{r.requesterName}</span>
                      <StatusBadge s={r.status} />
                    </div>
                    <div className="text-xs text-slate-600 break-words mt-0.5">{r.hospitalName} • {r.locationName}</div>
                    {r.requesterMobile && (
                      <a href={`tel:${r.requesterMobile}`} className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-red-600 hover:underline mt-1">
                        <Phone className="w-3 h-3" /> {r.requesterMobile}
                      </a>
                    )}
                  </div>
                  <Link to={`/donor/request/${r._id}`} className="btn btn-outline btn-sm shrink-0 w-full sm:w-auto">View</Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm py-8 text-center">You have not accepted any {d.bloodGroup} requests yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}

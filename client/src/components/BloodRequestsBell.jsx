import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Bell, X, RefreshCw, MapPin, Clock, ClipboardList, CheckCircle2 } from 'lucide-react'
import { BloodChip, UrgencyBadge, StatusBadge, BloodDropIcon } from './ui'
import { useAuth } from '../context/AuthContext'

export default function BloodRequestsBell() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [data, setData] = useState({
    totalActive: 0,
    totalRequests: 0,
    fulfilledCount: 0,
    byBloodGroup: {},
    allByGroup: {},
    requests: [],
    recentUpdates: [],
  })
  const [loading, setLoading] = useState(false)

  const loadSummary = async () => {
    try {
      const token = localStorage.getItem('cbc_token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const sumRes = await fetch('/api/blood-requests/active/summary', { headers }).then((r) => (r.ok ? r.json() : null))
      if (sumRes) {
        setData((prev) => ({
          ...prev,
          totalActive: sumRes.totalActive || 0,
          totalRequests: sumRes.totalRequests || 0,
          fulfilledCount: sumRes.fulfilledCount ?? prev.fulfilledCount,
          byBloodGroup: sumRes.byBloodGroup || prev.byBloodGroup,
          allByGroup: sumRes.allByGroup || prev.allByGroup,
        }))
      }
    } catch (_) { }
  }

  const loadData = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('cbc_token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}

      const [sumRes, allRes] = await Promise.all([
        fetch('/api/blood-requests/active/summary', { headers }).then((r) => (r.ok ? r.json() : null)),
        fetch('/api/blood-requests/all', { headers }).then((r) => (r.ok ? r.json() : null)),
      ])

      const list = allRes?.requests || []
      const allByGroup = {}
      list.forEach((r) => {
        allByGroup[r.bloodGroup] = (allByGroup[r.bloodGroup] || 0) + 1
      })

      const fulfilledTotal = list.filter((r) => r.status === 'FULFILLED').length

      setData({
        totalActive: sumRes?.totalActive || 0,
        totalRequests: allRes?.total || list.length || 0,
        fulfilledCount: sumRes?.fulfilledCount ?? fulfilledTotal,
        byBloodGroup: sumRes?.byBloodGroup || {},
        allByGroup,
        requests: list,
        recentUpdates: allRes?.recentUpdates || [],
      })
    } catch (_) {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSummary()
    const timer = setInterval(() => {
      if (document.hidden) return
      if (open) loadData()
      else loadSummary()
    }, 30000)
    return () => clearInterval(timer)
  }, [open])

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  const isPendingStatus = (s) => ['CREATED', 'MATCHING', 'DONORS_NOTIFIED', 'DONOR_RESPONDED'].includes(s)
  const displayRequests =
    activeTab === 'pending'
      ? data.requests.filter((r) => isPendingStatus(r.status))
      : activeTab === 'fulfilled'
        ? data.requests.filter((r) => r.status === 'FULFILLED')
        : data.requests

  const badgeCount = data.totalRequests > 0 ? data.totalRequests : data.totalActive

  const requestViewPath = (r) => {
    if (user?.role === 'donor') return `/donor/request/${r._id}`
    if (user?.role === 'requester') return '/requester/my-requests'
    if (user?.role === 'admin') return '/admin/requests'
    return '/login'
  }

  const modalContent = open ? (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-6 bg-slate-900/75 backdrop-blur-sm animate-fade-in"
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
    >
      <div className="absolute inset-0" onClick={() => setOpen(false)} />

      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border border-slate-200 text-slate-800 relative z-10 overflow-hidden animate-scale-up">
        <div className="p-3.5 sm:p-5 sm:px-6 border-b border-slate-100 flex items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-red-50 via-rose-50/40 to-white shrink-0">
          <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-red-600 text-white flex items-center justify-center font-black shadow-sm shrink-0">
              <BloodDropIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm sm:text-lg text-slate-900 flex flex-wrap items-center gap-1.5 sm:gap-2 leading-snug">
                <span>Coimbatore Blood Requests &amp; Notifications</span>
                <span className="badge badge-critical text-[11px] sm:text-xs">
                  {data.totalActive} Pending • {data.fulfilledCount} Fulfilled
                </span>
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Live emergency request status — see fulfilled and pending requests across Coimbatore
              </p>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-900 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Close"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6 flex-1">
          {data.recentUpdates.length > 0 && (
            <div className="bg-slate-50/90 p-3 sm:p-4 rounded-2xl border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <h4 className="text-[11px] sm:text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span>Latest Status Notifications</span>
                </h4>
                <span className="text-[11px] text-slate-500 font-semibold">Fulfilled &amp; Pending Updates</span>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {data.recentUpdates.slice(0, 5).map((u) => {
                  const fulfilled = u.currentStatus === 'FULFILLED' || u.status === 'FULFILLED'
                  const stillPending = isPendingStatus(u.currentStatus)
                  return (
                    <div
                      key={u._id}
                      className={`p-2.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${fulfilled ? 'bg-emerald-50/80 border-emerald-200' : 'bg-white border-slate-200'
                        }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap font-semibold text-slate-800">
                          {fulfilled ? (
                            <span className="badge badge-accepted text-[10px]">
                              <CheckCircle2 className="w-3 h-3" /> Fulfilled
                            </span>
                          ) : stillPending ? (
                            <span className="badge bg-amber-100 text-amber-800 text-[10px]">
                              <Clock className="w-3 h-3" /> Still Pending
                            </span>
                          ) : (
                            <StatusBadge s={u.currentStatus} />
                          )}
                          {u.bloodGroup && <span className="font-bold text-red-600">{u.bloodGroup}</span>}
                          <span className="truncate">{u.hospitalName || u.requestId}</span>
                        </div>
                        <div className="text-slate-600 mt-0.5 break-words">{u.note}</div>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0">{u.when}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="bg-slate-50/90 p-3 sm:p-5 rounded-2xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-[11px] sm:text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <BloodDropIcon className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>Demands By Blood Group</span>
              </h4>
              <span className="text-[11px] font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                8 Blood Groups
              </span>
            </div>

            <div className="grid grid-cols-2 min-[380px]:grid-cols-4 sm:grid-cols-8 gap-2 sm:gap-2.5">
              {bloodGroups.map((bg) => {
                const activeCount = data.byBloodGroup[bg] || 0
                const totalGroupCount = data.allByGroup[bg] || activeCount
                const isHot = activeCount > 0 || totalGroupCount > 0

                return (
                  <div
                    key={bg}
                    className={`rounded-xl sm:rounded-2xl p-2 sm:p-2.5 text-center border transition-all ${isHot
                      ? 'bg-white border-red-300 shadow-sm'
                      : 'bg-slate-100/70 border-slate-200/80 opacity-60'
                      }`}
                  >
                    <div className="flex justify-center mb-1.5">
                      <BloodChip group={bg} size="sm" />
                    </div>
                    <div className={`text-base sm:text-lg font-black leading-none ${isHot ? 'text-red-600' : 'text-slate-400'}`}>
                      {totalGroupCount}
                    </div>
                    <div className="text-[9px] font-bold text-slate-400 uppercase mt-1">
                      {activeCount > 0 ? `${activeCount} Pending` : 'Total'}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-3.5 py-2 min-h-[36px] rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'all'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  All ({data.totalRequests})
                </button>
                <button
                  onClick={() => setActiveTab('pending')}
                  className={`px-3.5 py-2 min-h-[36px] rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'pending'
                    ? 'bg-red-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  Pending ({data.totalActive})
                </button>
                <button
                  onClick={() => setActiveTab('fulfilled')}
                  className={`px-3.5 py-2 min-h-[36px] rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'fulfilled'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  Fulfilled ({data.fulfilledCount})
                </button>
              </div>
              <button
                onClick={loadData}
                disabled={loading}
                className="text-xs text-red-600 font-bold hover:underline flex items-center gap-1 py-1.5 px-2 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {displayRequests.length ? (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {displayRequests.map((r) => {
                  const fulfilled = r.status === 'FULFILLED'
                  const stillPending = isPendingStatus(r.status)
                  return (
                    <div
                      key={r._id}
                      className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm ${fulfilled
                        ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/70'
                        : 'border-slate-100 hover:border-red-200 bg-slate-50/60 hover:bg-white'
                        }`}
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <BloodChip group={r.bloodGroup} size="sm" />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-2 flex-wrap">
                            <span className="break-words">{r.hospitalName}</span>
                            {fulfilled ? (
                              <span className="badge badge-accepted">
                                <CheckCircle2 className="w-3 h-3" /> Fulfilled
                              </span>
                            ) : stillPending ? (
                              <span className="badge bg-amber-100 text-amber-800">
                                <Clock className="w-3 h-3" /> Still Pending
                              </span>
                            ) : null}
                            <StatusBadge s={r.status} />
                          </div>
                          <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                            <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3 text-slate-400 shrink-0" /> {r.locationName}</span>
                            <span className="inline-flex items-center gap-1"><BloodDropIcon className="w-3 h-3 text-red-600 shrink-0" /> {r.unitsRequired} unit{r.unitsRequired === 1 ? '' : 's'}</span>
                            <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3 text-slate-400 shrink-0" /> {r.createdAgo}</span>
                            {r.acceptedCount > 0 && (
                              <span className="text-emerald-700 font-semibold">{r.acceptedCount} donor accepted</span>
                            )}
                          </div>
                          {r.latestNote && (
                            <div className="text-[11px] text-slate-500 mt-1 break-words">
                              {r.latestNote} {r.updatedAgo ? `(${r.updatedAgo})` : ''}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70 shrink-0">
                        <UrgencyBadge u={r.urgency} />
                        <Link
                          to={requestViewPath(r)}
                          onClick={() => setOpen(false)}
                          className="btn btn-primary btn-sm text-xs py-1.5 px-3 rounded-lg font-bold"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-slate-500 text-xs flex flex-col items-center gap-2">
                <ClipboardList className="w-6 h-6 text-slate-400" />
                <span>No {activeTab === 'fulfilled' ? 'fulfilled ' : activeTab === 'pending' ? 'pending ' : ''}blood requests found.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  ) : null

  return (
    <>
      <button
        onClick={() => {
          setOpen(true)
          loadData()
        }}
        className="bell-btn relative p-2 rounded-full hover:bg-red-50 text-slate-700 transition-all duration-150 cursor-pointer flex items-center justify-center shrink-0"
        title="Live Blood Requests & Demands"
        aria-label="Live Blood Requests & Demands"
      >
        <Bell className="w-5 h-5" />
        {badgeCount > 0 && (
          <span className="bell-dot">
            {badgeCount > 9 ? '9+' : badgeCount}
          </span>
        )}
      </button>

      {typeof document !== 'undefined' && createPortal(modalContent, document.body)}
    </>
  )
}

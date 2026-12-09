import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  MapPin, Calendar, Clock, Users, X, HeartHandshake,
  Check, Ruler, Phone, History, AlertTriangle, ArrowLeft
} from 'lucide-react'
import api from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { Loader, BloodChip, UrgencyBadge, StatusBadge, BloodDropIcon } from '../../components/ui'
import { formatDate, ACTIVE_STATUSES } from '../../utils/helpers'
import useAutoRefresh from '../../utils/useAutoRefresh'

export default function RequesterRequestDetails() {
  const { id } = useParams()
  const { showToast } = useToast()
  const [r, setR] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => api(`/requesters/requests/${id}`).then(setR).catch((e) => setError(e.message)), [id])
  useEffect(() => { load() }, [load])
  useAutoRefresh(load, 15000)

  const fulfill = async () => {
    if (!confirm('Mark this blood request as fulfilled? Donors and home status notifications will update.')) return
    try { await api(`/requesters/requests/${id}/fulfill`, { method: 'PATCH' }); showToast('Request marked as fulfilled!', 'success'); load() }
    catch (e) { showToast(e.message, 'error') }
  }

  const cancel = async () => {
    if (!confirm('Cancel this blood request? Matching donors will be informed.')) return
    try { await api(`/requesters/requests/${id}/cancel`, { method: 'PATCH' }); showToast('Request cancelled.', 'success'); load() }
    catch (e) { showToast(e.message, 'error') }
  }

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!r) return <Loader />
  const isActive = ACTIVE_STATUSES.includes(r.status) || r.status === 'NO_RESPONSE'

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      <Link to="/requester/my-requests" className="text-sm text-slate-500 hover:text-red-600 mb-4 inline-flex items-center gap-1.5">
        <ArrowLeft className="w-4 h-4" /> My Requests
      </Link>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <BloodChip group={r.bloodGroup} />
                <div className="min-w-0"><div className="font-mono text-xs text-slate-400">{r.requestId}</div><div className="font-bold text-base sm:text-lg text-slate-800 break-words">{r.hospitalName}</div></div>
              </div>
              <div className="flex items-center gap-2 flex-wrap"><UrgencyBadge u={r.urgency} /><StatusBadge s={r.status} /></div>
            </div>
            <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3 sm:gap-4 text-sm">
              <Row icon={<BloodDropIcon className="w-3.5 h-3.5 text-red-600" />} label="Units" value={r.unitsRequired} />
              <Row icon={<MapPin className="w-3.5 h-3.5" />} label="Location" value={r.locationName} />
              <Row icon={<Calendar className="w-3.5 h-3.5" />} label="Required" value={`${formatDate(r.requiredDate)} ${r.requiredTime || ''}`} />
              <Row icon={<Clock className="w-3.5 h-3.5" />} label="Created" value={r.createdAgo} />
              <Row icon={<Users className="w-3.5 h-3.5" />} label="Donors Notified" value={r.matchedDonorCount} />
            </div>
            {r.message && <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600"><b>Message:</b> {r.message}</div>}
            {isActive && (
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={fulfill} className="btn btn-success btn-sm">
                  <Check className="w-4 h-4" /> Mark Fulfilled
                </button>
                <button onClick={cancel} className="btn btn-danger btn-sm">
                  <X className="w-4 h-4" /> Cancel Request
                </button>
              </div>
            )}
          </div>

          <div className="card p-4 sm:p-6">
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 text-emerald-600" /> Donor Responses
            </h3>
            {r.responses.length ? (
              <div className="space-y-3">
                {r.responses.map((res, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-xl border transition-all ${res.responseStatus === 'ACCEPTED'
                        ? 'bg-emerald-50/80 border-emerald-300 shadow-sm'
                        : 'bg-slate-50 border-slate-200'
                      }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <BloodChip group={res.bloodGroup} size="sm" />
                        <div>
                          <div className="font-bold text-slate-800 text-sm flex items-center gap-2 flex-wrap">
                            <span>{res.donorName}</span>
                            {res.responseStatus === 'ACCEPTED' ? (
                              <span className="badge badge-accepted"><Check className="w-3 h-3" /> Accepted to Donate</span>
                            ) : (
                              <span className="badge badge-rejected"><X className="w-3 h-3" /> Declined</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-x-3">
                            {res.donorLocation && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {res.donorLocation}</span>}
                            <span className="inline-flex items-center gap-1"><Ruler className="w-3 h-3" /> {res.distanceKm != null ? res.distanceKm + ' km away' : 'Nearby'}</span>
                            <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {res.respondedAgo}</span>
                          </div>
                        </div>
                      </div>

                      {res.responseStatus === 'ACCEPTED' && res.donorMobile && (
                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          <a
                            href={`tel:${res.donorMobile}`}
                            className="btn btn-success btn-sm w-full sm:w-auto text-xs font-bold px-3 py-2 shadow-sm hover:scale-105"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call:</span>
                            <span className="font-mono">{res.donorMobile}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-slate-400 text-sm py-4 text-center">No donor responses yet. Matching donors are being notified.</p>}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
              <History className="w-4 h-4 text-slate-600" /> Status History
            </h3>
            <div className="space-y-3">
              {r.history.length ? r.history.map((h, i) => (
                <div key={i} className="flex gap-3 text-sm">
                  <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-700">{h.status.replace(/_/g, ' ')}</span>
                    <div className="text-xs text-slate-400">{h.note} • {h.when} • by {h.changedBy}</div>
                  </div>
                </div>
              )) : <p className="text-slate-400 text-sm">No history.</p>}
            </div>
          </div>
          <div className="card p-5 bg-amber-50 border-amber-100 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800"><b>Disclaimer:</b> A donor response indicates willingness — it does not confirm actual donation. Coordinate directly with the donor/medical team.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ icon, label, value }) {
  return (
    <div>
      <div className="text-xs text-slate-400 uppercase flex items-center gap-1.5">
        {icon}<span>{label}</span>
      </div>
      <div className="font-semibold text-slate-700 mt-0.5">{value}</div>
    </div>
  )
}

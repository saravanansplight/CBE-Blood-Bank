import { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MapPin, X, Ruler, Phone } from 'lucide-react'
import api from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { PageHeader, Loader, EmptyState, BloodChip, UrgencyBadge, StatusBadge, BloodDropIcon } from '../../components/ui'
import { formatDate, ACTIVE_STATUSES } from '../../utils/helpers'
import useAutoRefresh from '../../utils/useAutoRefresh'

export default function AdminRequests() {
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const filterUrgency = searchParams.get('urgency')
  const filterStatus = searchParams.get('status')
  const filterActive = searchParams.get('active') === 'true'
  const filterResponded = searchParams.get('responded') === 'true'

  const [data, setData] = useState(null)
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => api('/admin/requests').then(setData).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])
  useAutoRefresh(load, 20000)

  const view = async (id) => { try { setDetail(await api(`/admin/requests/${id}`)) } catch (e) { showToast(e.message, 'error') } }
  const updateStatus = async (id) => {
    const status = document.getElementById('statusSel').value
    try { await api(`/admin/requests/${id}/status`, { method: 'PATCH', body: { status } }); showToast('Status updated.', 'success'); setDetail(null); load() }
    catch (e) { showToast(e.message, 'error') }
  }

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!data) return <Loader />

  const updateFilter = (next) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(next).forEach(([k, v]) => {
      if (v) params.set(k, v)
      else params.delete(k)
    })
    setSearchParams(params)
  }

  const requestsToShow = data.requests.filter((r) => {
    const matchesActive = !filterActive || ACTIVE_STATUSES.includes(r.status)
    const matchesUrgency = !filterUrgency || r.urgency === filterUrgency
    const matchesStatus = !filterStatus || r.status === filterStatus
    const matchesResponded = !filterResponded || (r.responseCount || 0) > 0 || r.status === 'DONOR_RESPONDED'
    return matchesActive && matchesUrgency && matchesStatus && matchesResponded
  })

  const hasFilter = Boolean(filterUrgency || filterStatus || filterActive || filterResponded)
  const activeCount = data.requests.filter((r) => ACTIVE_STATUSES.includes(r.status)).length
  const respondedCount = data.requests.filter((r) => (r.responseCount || 0) > 0 || r.status === 'DONOR_RESPONDED').length

  const subtitleParts = []
  if (filterActive) subtitleParts.push('Active')
  if (filterResponded) subtitleParts.push('Responded')
  if (filterUrgency) subtitleParts.push(filterUrgency)
  if (filterStatus) subtitleParts.push(filterStatus.replace(/_/g, ' '))

  return (
    <div className="animate-fade-in">
      <PageHeader
        icon={<BloodDropIcon className="w-6 h-6 text-red-600" />}
        title="Request Management"
        subtitle={
          hasFilter
            ? `Showing ${subtitleParts.join(' • ')} requests (${requestsToShow.length}).`
            : `All blood requests with requester contacts and status control (${requestsToShow.length}).`
        }
      >
        {hasFilter && (
          <Link to="/admin/requests" className="btn btn-outline btn-sm">
            Clear Filter <X className="w-3.5 h-3.5" />
          </Link>
        )}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={`btn btn-sm ${!hasFilter ? 'btn-primary' : 'btn-outline'}`}
        >
          All ({data.requests.length})
        </button>
        <button
          type="button"
          onClick={() => updateFilter({ active: filterActive ? '' : 'true', responded: '', status: '' })}
          className={`btn btn-sm ${filterActive ? 'btn-primary' : 'btn-outline'}`}
        >
          Active ({activeCount})
        </button>
        <button
          type="button"
          onClick={() => updateFilter({ responded: filterResponded ? '' : 'true', active: '', status: '' })}
          className={`btn btn-sm ${filterResponded ? 'btn-primary' : 'btn-outline'}`}
        >
          With Responses ({respondedCount})
        </button>
        <span className="hidden sm:inline text-slate-300">|</span>
        {['Normal', 'Urgent', 'Critical'].map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => updateFilter({ urgency: filterUrgency === u ? '' : u })}
            className={`btn btn-sm ${filterUrgency === u ? 'btn-primary' : 'btn-outline'}`}
          >
            {u}
          </button>
        ))}
      </div>

      {!requestsToShow.length ? (
        <EmptyState msg="No blood requests match this filter." icon={<BloodDropIcon className="w-7 h-7 text-red-500" />} />
      ) : (
        <div className="space-y-3">
          {requestsToShow.map((r) => (
            <div key={r._id} className="card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap min-w-0">
                <BloodChip group={r.bloodGroup} size="sm" />
                <div className="min-w-0">
                  <div className="font-mono text-xs text-slate-400">{r.requestId}</div>
                  <div className="font-semibold text-slate-800 text-sm break-words">{r.requesterName} • {r.hospitalName}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-x-2.5 gap-y-1 flex-wrap mt-0.5">
                    {r.requesterMobile && (
                      <a href={`tel:${r.requesterMobile}`} className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700 hover:text-red-600">
                        <Phone className="w-3 h-3 text-red-500" /> {r.requesterMobile}
                      </a>
                    )}
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {r.locationName}</span>
                    <span>• {r.unitsRequired}u • {r.createdAgo}</span>
                    {(r.responseCount || 0) > 0 && (
                      <span className="text-emerald-700 font-semibold">• {r.responseCount} response(s)</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <UrgencyBadge u={r.urgency} /><StatusBadge s={r.status} />
                <button onClick={() => view(r._id)} className="btn btn-primary btn-sm">View</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4" onClick={(e) => e.target === e.currentTarget && setDetail(null)}>
          <div className="card p-4 sm:p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-start sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-3 min-w-0"><BloodChip group={detail.request.bloodGroup} /><div className="min-w-0"><div className="font-mono text-xs text-slate-400">{detail.request.requestId}</div><div className="font-bold text-slate-800 break-words">{detail.request.hospitalName}</div></div></div>
              <button onClick={() => setDetail(null)} className="btn btn-ghost btn-sm min-w-[40px] min-h-[40px] p-1.5 shrink-0" aria-label="Close modal"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-4">
              <div><b>Requester:</b> {detail.request.requesterName}</div>
              <div>
                <b>Requester Phone:</b>{' '}
                {detail.request.requesterMobile ? (
                  <a href={`tel:${detail.request.requesterMobile}`} className="inline-flex items-center gap-1 font-mono font-semibold text-red-600 hover:underline">
                    <Phone className="w-3.5 h-3.5" /> {detail.request.requesterMobile}
                  </a>
                ) : (
                  <span className="text-slate-400">N/A</span>
                )}
              </div>
              <div><b>Units:</b> {detail.request.unitsRequired}</div>
              <div><b>Location:</b> {detail.request.locationName}</div>
              <div><b>Urgency:</b> {detail.request.urgency}</div>
              <div><b>Required:</b> {formatDate(detail.request.requiredDate)} {detail.request.requiredTime || ''}</div>
              <div className="sm:col-span-2"><b>Status:</b> <StatusBadge s={detail.request.status} /></div>
            </div>
            {detail.request.message && <div className="rounded-xl bg-slate-50 p-3 text-sm mb-4">{detail.request.message}</div>}
            <h4 className="font-bold text-slate-700 mb-2">Matching Donors &amp; Responses</h4>
            <div className="space-y-2 mb-4">
              {detail.matches.length ? detail.matches.map((m, i) => (
                <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-100">
                  <div className="text-sm flex items-center gap-x-2 gap-y-1 flex-wrap">
                    <b>{m.donorName}</b>
                    {m.donorMobile && (
                      <a href={`tel:${m.donorMobile}`} className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-red-600 hover:underline">
                        <Phone className="w-3 h-3" /> {m.donorMobile}
                      </a>
                    )}
                    <span>• {m.bloodGroup}</span>
                    <span className="inline-flex items-center gap-1"><Ruler className="w-3.5 h-3.5 text-slate-400" /> {m.distanceKm != null ? m.distanceKm + ' km' : 'N/A'}</span>
                  </div>
                  <span className={`badge w-fit ${m.responseStatus === 'ACCEPTED' ? 'badge-accepted' : m.responseStatus === 'REJECTED' ? 'badge-rejected' : 'badge-pending'}`}>{m.responseStatus}</span>
                </div>
              )) : <p className="text-sm text-slate-400">No matching donors recorded.</p>}
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 sm:items-center pt-3 border-t border-slate-100">
              <span className="text-sm text-slate-500">Update status:</span>
              <select id="statusSel" className="select w-full sm:max-w-xs" defaultValue={detail.request.status}>
                {['DONORS_NOTIFIED', 'DONOR_RESPONDED', 'FULFILLED', 'CANCELLED', 'EXPIRED', 'NO_RESPONSE'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <button onClick={() => updateStatus(detail.request._id)} className="btn btn-primary btn-sm w-full sm:w-auto">Update</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

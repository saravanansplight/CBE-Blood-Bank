import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Users, MapPin, Check, Phone } from 'lucide-react'
import api from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { PageHeader, Loader, EmptyState, BloodChip, AvailabilityBadge } from '../../components/ui'

export default function AdminDonors() {
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab') || 'donors'
  const tab = ['donors', 'active-users', 'active-donors', 'inactive-donors', 'requesters'].includes(rawTab)
    ? rawTab
    : 'donors'

  const [donors, setDonors] = useState(null)
  const [requesters, setRequesters] = useState(null)
  const [error, setError] = useState('')

  const load = () =>
    Promise.all([api('/admin/donors'), api('/admin/requesters')])
      .then(([dRes, rRes]) => {
        setDonors(dRes.donors || [])
        setRequesters(rRes.requesters || [])
      })
      .catch((e) => setError(e.message))

  useEffect(() => { load() }, [])

  const verify = async (id) => {
    try {
      const d = await api(`/admin/donors/${id}/verify`, { method: 'PATCH' })
      showToast(d.message, 'success')
      load()
    } catch (e) {
      showToast(e.message, 'error')
    }
  }

  const toggle = async (id) => {
    try {
      const d = await api(`/admin/donors/${id}/activate`, { method: 'PATCH' })
      showToast(d.message, 'success')
      load()
    } catch (e) {
      showToast(e.message, 'error')
    }
  }

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!donors || !requesters) return <Loader />

  const activeDonors = donors.filter((d) => d.isActive)
  const inactiveDonors = donors.filter((d) => !d.isActive)
  const activeRequesters = requesters.filter((r) => r.isActive !== false)

  const combinedActiveUsers = [
    ...activeDonors.map((d) => ({ ...d, userRole: 'donor' })),
    ...activeRequesters.map((r) => ({ ...r, userRole: 'requester' })),
  ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const rows =
    tab === 'active-users'
      ? combinedActiveUsers
      : tab === 'active-donors'
        ? activeDonors.map((d) => ({ ...d, userRole: 'donor' }))
        : tab === 'inactive-donors'
          ? inactiveDonors.map((d) => ({ ...d, userRole: 'donor' }))
          : tab === 'requesters'
            ? requesters.map((r) => ({ ...r, userRole: 'requester' }))
            : donors.map((d) => ({ ...d, userRole: 'donor' }))

  const tabs = [
    { id: 'donors', label: `All Donors (${donors.length})` },
    { id: 'active-users', label: `Active Users (${combinedActiveUsers.length})` },
    { id: 'active-donors', label: `Active Donors (${activeDonors.length})` },
    { id: 'inactive-donors', label: `Inactive (${inactiveDonors.length})` },
    { id: 'requesters', label: `Requesters (${requesters.length})` },
  ]

  const subtitle =
    tab === 'active-users'
      ? 'Currently active donors and requesters with verified phone numbers.'
      : tab === 'requesters'
        ? 'Registered blood requesters and their contact numbers.'
        : 'Donor names and phone numbers reflect the latest profile updates.'

  return (
    <div className="animate-fade-in">
      <PageHeader
        icon={<Users className="w-6 h-6 text-red-600" />}
        title="Users &amp; Donor Management"
        subtitle={subtitle}
      />

      <div className="flex flex-wrap gap-2 mb-4">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSearchParams(t.id === 'donors' ? {} : { tab: t.id })}
            className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-outline'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {!rows.length ? (
        <EmptyState msg="No users match this filter." icon={<Users className="w-7 h-7" />} />
      ) : (
        <>
          {/* Mobile & small tablet card view */}
          <div className="md:hidden space-y-3">
            {rows.map((u) => (
              <div key={`${u.userRole}-${u._id}`} className="card p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-800 break-words">{u.fullName}</span>
                      <span className={`badge ${u.userRole === 'donor' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
                        {u.userRole === 'donor' ? 'Donor' : 'Requester'}
                      </span>
                    </div>
                    <div className="mt-1">
                      <a href={`tel:${u.mobile}`} className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-700 hover:text-red-600">
                        <Phone className="w-3.5 h-3.5 text-red-500 shrink-0" /> {u.mobile || 'N/A'}
                      </a>
                    </div>
                    <div className="text-xs text-slate-500 break-all mt-0.5">{u.email || `@${u.username}`}</div>
                    {u.userRole === 'donor' ? (
                      <div className="text-xs text-slate-500 inline-flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {u.locationName}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 mt-1">{u.requestCount || 0} blood request(s)</div>
                    )}
                  </div>
                  {u.userRole === 'donor' && <BloodChip group={u.bloodGroup} size="sm" />}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {u.userRole === 'donor' && <AvailabilityBadge a={u.availabilityStatus} />}
                  {u.userRole === 'donor' && (u.isVerified ? <span className="badge badge-accepted"><Check className="w-3 h-3" /> Verified</span> : <span className="badge badge-pending">Pending</span>)}
                  {u.isActive ? <span className="badge badge-active">Active</span> : <span className="badge badge-cancelled">Inactive</span>}
                </div>
                {u.userRole === 'donor' && (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <button onClick={() => verify(u._id)} className="btn btn-outline btn-sm w-full">{u.isVerified ? 'Unverify' : 'Verify'}</button>
                    <button onClick={() => toggle(u._id)} className="btn btn-ghost btn-sm border border-slate-200 w-full">{u.isActive ? 'Deactivate' : 'Activate'}</button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Tablet & desktop table view */}
          <div className="hidden md:block card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Phone</th>
                    <th>Mail ID / Handle</th>
                    <th>Details</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={`${u.userRole}-${u._id}`}>
                      <td className="font-semibold text-slate-800">{u.fullName}</td>
                      <td>
                        <span className={`badge ${u.userRole === 'donor' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
                          {u.userRole === 'donor' ? 'Donor' : 'Requester'}
                        </span>
                      </td>
                      <td>
                        <a href={`tel:${u.mobile}`} className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-700 hover:text-red-600 whitespace-nowrap">
                          <Phone className="w-3.5 h-3.5 text-red-500 shrink-0" /> {u.mobile || 'N/A'}
                        </a>
                      </td>
                      <td className="text-slate-500 text-xs">{u.email || `@${u.username}`}</td>
                      <td>
                        {u.userRole === 'donor' ? (
                          <div className="flex items-center gap-2 flex-wrap">
                            <BloodChip group={u.bloodGroup} size="sm" />
                            <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" /> {u.locationName}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-600">{u.requestCount || 0} request(s)</span>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {u.userRole === 'donor' && <AvailabilityBadge a={u.availabilityStatus} />}
                          {u.userRole === 'donor' && (u.isVerified ? <span className="badge badge-accepted"><Check className="w-3 h-3" /> Verified</span> : <span className="badge badge-pending">Pending</span>)}
                          {u.isActive ? <span className="badge badge-active">Active</span> : <span className="badge badge-cancelled">Inactive</span>}
                        </div>
                      </td>
                      <td>
                        {u.userRole === 'donor' ? (
                          <div className="flex items-center gap-1">
                            <button onClick={() => verify(u._id)} className="btn btn-ghost btn-sm">{u.isVerified ? 'Unverify' : 'Verify'}</button>
                            <button onClick={() => toggle(u._id)} className="btn btn-ghost btn-sm">{u.isActive ? 'Deactivate' : 'Activate'}</button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

import { useState, useEffect } from 'react'
import { Users, MapPin, Check } from 'lucide-react'
import api from '../../api/client'
import { useToast } from '../../context/ToastContext'
import { PageHeader, Loader, BloodChip, AvailabilityBadge } from '../../components/ui'

export default function AdminDonors() {
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = () => api('/admin/donors').then(setData).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  const verify = async (id) => { try { const d = await api(`/admin/donors/${id}/verify`, { method: 'PATCH' }); showToast(d.message, 'success'); load() } catch (e) { showToast(e.message, 'error') } }
  const toggle = async (id) => { try { const d = await api(`/admin/donors/${id}/activate`, { method: 'PATCH' }); showToast(d.message, 'success'); load() } catch (e) { showToast(e.message, 'error') } }

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!data) return <Loader />

  return (
    <div className="animate-fade-in">
      <PageHeader
        icon={<Users className="w-6 h-6 text-red-600" />}
        title="Donor Management"
        subtitle="Donor names reflect the latest profile updates."
      />

      {/* Mobile & small tablet card view */}
      <div className="md:hidden space-y-3">
        {data.donors.map((d) => (
          <div key={d._id} className="card p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-slate-800 break-words">{d.fullName}</div>
                <div className="text-xs text-slate-500 break-all mt-0.5">{d.email || `@${d.username}`}</div>
                <div className="text-xs text-slate-500 inline-flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {d.locationName}
                </div>
              </div>
              <BloodChip group={d.bloodGroup} size="sm" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <AvailabilityBadge a={d.availabilityStatus} />
              {d.isVerified ? <span className="badge badge-accepted"><Check className="w-3 h-3" /> Verified</span> : <span className="badge badge-pending">Pending</span>}
              {d.isActive ? <span className="badge badge-active">Active</span> : <span className="badge badge-cancelled">Inactive</span>}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <button onClick={() => verify(d._id)} className="btn btn-outline btn-sm w-full">{d.isVerified ? 'Unverify' : 'Verify'}</button>
              <button onClick={() => toggle(d._id)} className="btn btn-ghost btn-sm border border-slate-200 w-full">{d.isActive ? 'Deactivate' : 'Activate'}</button>
            </div>
          </div>
        ))}
      </div>

      {/* Tablet & desktop table view */}
      <div className="hidden md:block card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>Name</th><th>Mail ID / Handle</th><th>Blood</th><th>Location</th><th>Availability</th><th>Verified</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {data.donors.map((d) => (
                <tr key={d._id}>
                  <td className="font-semibold text-slate-800">{d.fullName}</td>
                  <td className="text-slate-500 text-xs">{d.email || `@${d.username}`}</td>
                  <td><BloodChip group={d.bloodGroup} size="sm" /></td>
                  <td><span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {d.locationName}</span></td>
                  <td><AvailabilityBadge a={d.availabilityStatus} /></td>
                  <td>{d.isVerified ? <span className="badge badge-accepted"><Check className="w-3 h-3" /> Verified</span> : <span className="badge badge-pending">Pending</span>}</td>
                  <td>{d.isActive ? <span className="badge badge-active">Active</span> : <span className="badge badge-cancelled">Inactive</span>}</td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button onClick={() => verify(d._id)} className="btn btn-ghost btn-sm">{d.isVerified ? 'Unverify' : 'Verify'}</button>
                      <button onClick={() => toggle(d._id)} className="btn btn-ghost btn-sm">{d.isActive ? 'Deactivate' : 'Activate'}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

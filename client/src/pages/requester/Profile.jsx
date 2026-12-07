import { useState, useEffect } from 'react'
import { User, Save, KeyRound } from 'lucide-react'
import api from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { PageHeader, Loader } from '../../components/ui'

export default function RequesterProfile() {
  const { updateName } = useAuth()
  const { showToast } = useToast()
  const [reqData, setReqData] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })

  useEffect(() => {
    api('/requesters/profile')
      .then((data) => {
        setReqData(data)
        updateName(data.requester.fullName)
        setForm({
          fullName: data.requester.fullName,
          username: data.requester.username,
          email: data.requester.email,
          mobile: data.requester.mobile,
        })
      })
      .catch((e) => setError(e.message))
  }, [updateName])

  if (error) return <div className="card p-8 text-center text-red-600">{error}</div>
  if (!form || !reqData) return <Loader />

  const set = (k, v) => setForm({ ...form, [k]: v })

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const data = await api('/requesters/profile', { method: 'PUT', body: form })
      setReqData({ ...reqData, requester: data.requester })
      updateName(data.requester.fullName)
      showToast('Profile updated successfully!', 'success')
    } catch (err) {
      showToast(err.message, 'error')
    }
    setBusy(false)
  }

  const changePw = async (e) => {
    e.preventDefault()
    try {
      const data = await api('/requesters/password', { method: 'PUT', body: pw })
      showToast(data.message, 'success')
      setPw({ currentPassword: '', newPassword: '' })
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const r = reqData.requester

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <PageHeader
        icon={<User className="w-6 h-6 text-red-600" />}
        title="Requester Profile"
        subtitle="Manage your personal details and registered Mail ID for emergency blood requests."
      />

      <div className="grid lg:grid-cols-3 gap-5 sm:gap-6">
        <form onSubmit={save} className="card p-4 sm:p-6 lg:col-span-2 space-y-5">
          <h2 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3">Personal Information</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="field-label">Display Name *</label>
              <input
                className="input"
                value={form.fullName}
                onChange={(e) => set('fullName', e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label">Mail ID (Login Email) *</label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="field-label">Mobile Number *</label>
              <input
                className="input"
                value={form.mobile}
                pattern="[0-9]{10}"
                maxLength="10"
                placeholder="10-digit mobile"
                onChange={(e) => set('mobile', e.target.value)}
                required
              />
            </div>
            <div>
              <label className="field-label">User Handle / Username</label>
              <input
                className="input bg-slate-50 text-slate-500 cursor-not-allowed"
                value={form.username}
                disabled
              />
            </div>
          </div>

          <div className="pt-2">
            <button type="submit" disabled={busy} className="btn btn-primary w-full sm:w-auto px-6">
              <Save className="w-4 h-4" />
              <span>{busy ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>

        <div className="space-y-5">
          <div className="card p-6 text-center">
            <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-red-500 to-red-700 text-white flex items-center justify-center text-3xl font-extrabold mb-3 shadow-sm">
              {r.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="font-bold text-lg text-slate-800">{r.fullName}</div>
            <div className="text-xs text-slate-500 mt-0.5">{r.email}</div>
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-red-600 text-xs font-bold">
              <span>Verified Requester</span>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-around text-center">
              <div>
                <div className="text-xl font-extrabold text-slate-800">{reqData.stats?.totalRequests || 0}</div>
                <div className="text-[11px] uppercase tracking-wide text-slate-400">Total Requests</div>
              </div>
            </div>
          </div>

          <details className="card p-5">
            <summary className="cursor-pointer font-semibold text-slate-700 select-none flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-500" /> Change Password
            </summary>
            <form onSubmit={changePw} className="mt-4 space-y-3">
              <input
                type="password"
                className="input"
                placeholder="Current password"
                value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                required
              />
              <input
                type="password"
                className="input"
                placeholder="New password (min 6 chars)"
                minLength="6"
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                required
              />
              <button type="submit" className="btn btn-outline btn-sm w-full">
                Update Password
              </button>
            </form>
          </details>
        </div>
      </div>
    </div>
  )
}

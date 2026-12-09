import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { KeyRound, ArrowLeft } from 'lucide-react'
import api from '../api/client'
import { useAuth, portalHome } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Logo from '../components/Logo'
import { BloodDropIcon, HeartIcon } from '../components/ui'

export default function Login() {
  const { user, login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (user) navigate(portalHome(user.role), { replace: true }) }, [user, navigate])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        auth: false,
        body: { username: form.username.trim(), password: form.password },
      })
      login({ token: data.token, role: data.role, fullName: data.fullName })
      showToast('Login successful! Redirecting...', 'success')
      setTimeout(() => navigate(portalHome(data.role)), 700)
    } catch (err) {
      showToast(err.message, 'error'); setBusy(false)
    }
  }

  const fillDemo = (mail, pass) => {
    setForm({ username: mail, password: pass })
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 hero-grad hero-grid text-white p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center transition-all shrink-0"
            aria-label="Back to home"
            title="Back to home"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <Logo variant="light" />
        </div>
        <div>
          <h1 className="text-4xl font-extrabold leading-tight mb-4">Every second counts.<br />Every donor matters.</h1>
          <p className="text-red-100 max-w-md">Login to your portal — whether you donate blood, request it, or manage the network. Together we keep Coimbatore ready to respond.</p>
          <div className="flex gap-6 mt-8">
            <div><div className="text-3xl font-extrabold">15</div><div className="text-red-200 text-sm">Locations</div></div>
            <div><div className="text-3xl font-extrabold">8</div><div className="text-red-200 text-sm">Blood Groups</div></div>
          </div>
        </div>
        <p className="text-red-200 text-sm">© 2026 CBE BloodConnect</p>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-6 bg-slate-50 relative">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-between gap-2 mb-6 sm:mb-8">
            <Link
              to="/"
              className="w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm text-slate-600 hover:text-red-600 hover:border-red-200 flex items-center justify-center transition-colors shrink-0"
              aria-label="Back to home"
              title="Back to home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Logo />
            <span className="w-9 shrink-0" aria-hidden="true" />
          </div>
          <div className="card p-5 sm:p-8 animate-fade-in">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 mb-1">Welcome Back</h2>
            <p className="text-slate-500 text-sm mb-5 sm:mb-6">Login with your Mail ID to access your portal.</p>
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="field-label">Mail ID</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter your Mail ID (e.g. arun.o@example.com)"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="field-label">Password</label>
                <div className="relative">
                  <input type={show ? 'text' : 'password'} className="input pr-16" placeholder="Enter your password" value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })} required />
                  <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 text-xs sm:text-sm px-2 py-1.5 min-h-[34px] font-medium">{show ? 'Hide' : 'Show'}</button>
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn btn-primary w-full py-3 text-base">{busy ? 'Logging in...' : 'Login'}</button>
            </form>
            <div className="divider" />
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3 text-sm">
              <Link to="/donor-register" className="btn btn-outline btn-sm">
                <HeartIcon className="w-4 h-4 text-red-600" />
                <span>New Donor</span>
              </Link>
              <Link to="/requester-register" className="btn btn-outline btn-sm">
                <BloodDropIcon className="w-4 h-4 text-red-600" />
                <span>New Requester</span>
              </Link>
            </div>
            <Link to="/" className="flex items-center justify-center gap-1.5 text-sm text-slate-500 hover:text-red-600 mt-4 py-1.5">
              <ArrowLeft className="w-4 h-4" /> Back to home
            </Link>
          </div>

          <details className="mt-4 card p-4 text-sm">
            <summary className="cursor-pointer font-semibold text-slate-600 flex items-center gap-2 py-1">
              <KeyRound className="w-4 h-4 text-amber-500 shrink-0" /> Demo login credentials (click to fill)
            </summary>
            <div className="mt-3 grid gap-2 text-xs">
              {[
                { label: 'Admin', mail: 'admin', pass: 'admin123' },
                { label: 'Requester Mail ID', mail: 'priya1@example.com', pass: 'priya1' },
                { label: 'Donor (O+) Mail ID', mail: 'arun.o@example.com', pass: 'donor123' },
                { label: 'Donor (A+) Mail ID', mail: 'arun.a@example.com', pass: 'donor123' },
              ].map((d) => (
                <button
                  key={d.mail}
                  type="button"
                  onClick={() => fillDemo(d.mail, d.pass)}
                  className="bg-slate-50 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-lg px-3 py-2.5 min-h-[40px] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="break-words min-w-0"><b>{d.label}:</b> {d.mail} / {d.pass}</span>
                  <span className="text-[11px] font-semibold text-red-600 shrink-0">Fill</span>
                </button>
              ))}
            </div>
          </details>
        </div>
      </div>
    </div>
  )
}

import { Link } from 'react-router-dom'
import { MapPin, Ruler, Clock, Check, X, Inbox, ArrowRight, Phone, User } from 'lucide-react'
import { urgencyClass, statusClass, availabilityClass } from '../utils/helpers'

export function BloodDropIcon({ className = 'w-5 h-5', fill = 'currentColor' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill={fill} aria-hidden="true">
      <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
    </svg>
  )
}

export function HeartIcon({ className = 'w-5 h-5', fill = 'currentColor' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill={fill} aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
}

export function UrgencyDot({ u, className = '' }) {
  const color = u === 'Critical' ? 'bg-red-500' : u === 'Urgent' ? 'bg-amber-500' : 'bg-emerald-500'
  return <span className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${color} ${className}`} aria-hidden="true" />
}

export function BloodChip({ group, size = '' }) {
  return <span className={`bg-chip ${size === 'sm' ? 'bg-chip-sm' : ''}`}>{group}</span>
}

export function UrgencyBadge({ u }) {
  return (
    <span className={`badge ${urgencyClass(u)}`}>
      <UrgencyDot u={u} />
      <span>{u}</span>
    </span>
  )
}

export function StatusBadge({ s }) {
  return <span className={`badge ${statusClass(s)}`}>{s.replace(/_/g, ' ')}</span>
}

export function AvailabilityBadge({ a }) {
  return <span className={`badge ${availabilityClass(a)}`}>{a}</span>
}

export function StatCard({ label, value, icon, accent = 'red', to }) {
  const themes = {
    red: { text: 'text-red-600', bg: 'bg-red-50 text-red-600 border border-red-100' },
    green: { text: 'text-emerald-600', bg: 'bg-emerald-50 text-emerald-600 border border-emerald-100' },
    blue: { text: 'text-blue-600', bg: 'bg-blue-50 text-blue-600 border border-blue-100' },
    amber: { text: 'text-amber-600', bg: 'bg-amber-50 text-amber-600 border border-amber-100' },
  }
  const theme = themes[accent] || themes.red

  const inner = (
    <>
      <div className="flex-1 min-w-0">
        <div className={`text-2xl sm:text-3xl font-extrabold leading-tight ${theme.text}`}>{value}</div>
        <div className="text-xs sm:text-sm text-slate-500 font-semibold mt-0.5 leading-snug">{label}</div>
        {to && (
          <div className="text-[11px] font-bold text-slate-400 mt-1 flex items-center gap-1 group-hover:text-red-600 transition-colors">
            <span>View</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        )}
      </div>
      <div className={`stat-icon-box ${theme.bg}`}>
        {icon}
      </div>
    </>
  )

  if (to) {
    return (
      <Link to={to} className="card stat-card h-full p-4 sm:p-5 group cursor-pointer border border-slate-100 hover:border-red-200">
        {inner}
      </Link>
    )
  }

  return (
    <div className="card stat-card h-full p-4 sm:p-5 border border-slate-100">
      {inner}
    </div>
  )
}

export function Loader() {
  return <div className="flex justify-center py-20"><div className="spinner" /></div>
}

export function EmptyState({ msg, icon }) {
  return (
    <div className="card p-8 sm:p-12 text-center">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
        {icon || <Inbox className="w-7 h-7" />}
      </div>
      <p className="text-slate-500 text-sm sm:text-base">{msg}</p>
    </div>
  )
}

export function PageHeader({ title, subtitle, icon, children }) {
  return (
    <div className="mb-5 sm:mb-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 flex items-center gap-2.5">
            {icon && <span className="shrink-0">{icon}</span>}
            <span>{title}</span>
          </h1>
          {subtitle && <p className="text-slate-500 text-xs sm:text-sm mt-0.5">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}

// Shared blood-request card used by donor Active & Matching lists
export function RequestCard({ r, basePath }) {
  const matchBadge = r.isMatching
    ? <span className="badge badge-match"><span className="w-2 h-2 rounded-full bg-white" /> Matching Blood Group</span>
    : <span className="badge bg-slate-100 text-slate-500">Available Request</span>
  const respBadge = r.myResponse === 'ACCEPTED'
    ? <span className="badge badge-accepted"><Check className="w-3 h-3" /> You Accepted</span>
    : r.myResponse === 'REJECTED'
      ? <span className="badge badge-rejected"><X className="w-3 h-3" /> You Declined</span>
      : null
  return (
    <div className={`card card-hover p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 ${r.isMatching ? 'border-l-4 border-l-green-500' : ''}`}>
      <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
        <BloodChip group={r.bloodGroup} />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1">
            <span className="font-mono text-xs text-slate-400">{r.requestId}</span>
            {matchBadge}{respBadge}{r.myResponse === 'ACCEPTED' && r.status && <StatusBadge s={r.status} />}
          </div>
          <div className="font-bold text-slate-800 break-words">{r.hospitalName || 'Hospital'}</div>
          <div className="text-xs sm:text-sm text-slate-500 flex flex-wrap gap-x-3 sm:gap-x-4 gap-y-1 mt-0.5">
            {r.requesterName && (
              <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {r.requesterName}
              </span>
            )}
            {r.requesterMobile && (
              <a href={`tel:${r.requesterMobile}`} className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-red-600 hover:underline">
                <Phone className="w-3.5 h-3.5 shrink-0" /> {r.requesterMobile}
              </a>
            )}
            <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {r.locationName}</span>
            <span className="inline-flex items-center gap-1"><BloodDropIcon className="w-3.5 h-3.5 text-red-600 shrink-0" /> {r.unitsRequired} unit{r.unitsRequired === 1 ? '' : 's'}</span>
            {r.distance && <span className="inline-flex items-center gap-1"><Ruler className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {r.distance}</span>}
            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {r.respondedAgo || r.createdAgo}</span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
        <UrgencyBadge u={r.urgency} />
        <Link to={`${basePath}/${r._id}`} className="btn btn-primary btn-sm">View</Link>
      </div>
    </div>
  )
}

// Blood-group demand summary grid
export function BloodGroupSummary({ byGroup, total }) {
  const order = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-bold text-slate-800 text-sm sm:text-base">Current Active Requests — Blood Group Demand</h3>
        <span className="badge badge-critical shrink-0"><UrgencyDot u="Critical" /> {total} Active</span>
      </div>
      <div className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-2.5 sm:gap-3">
        {order.map((g) => {
          const n = byGroup[g] || 0
          const hot = n > 0
          return (
            <div key={g} className={`rounded-xl p-2.5 sm:p-3 text-center ${hot ? 'bg-red-50 border border-red-100' : 'bg-slate-50'}`}>
              <div className="flex justify-center mb-1"><BloodChip group={g} size="sm" /></div>
              <div className={`text-lg sm:text-xl font-extrabold ${hot ? 'text-red-600' : 'text-slate-400'}`}>{n}</div>
              <div className="text-[10px] text-slate-400 uppercase">{n === 1 ? 'Request' : 'Requests'}</div>
            </div>
          )
        })}
      </div>
      <div className="text-center text-sm text-slate-500 mt-4">Total: <b className="text-red-600">{total} Active Request{total === 1 ? '' : 's'}</b></div>
    </div>
  )
}

import { Link } from 'react-router-dom'

export default function Logo({ to = '/', variant = 'default' }) {
  const light = variant === 'light'
  return (
    <Link to={to} className="flex items-center gap-2 sm:gap-2.5 shrink-0 whitespace-nowrap group min-w-0">
      <span
        className="drop-logo shrink-0 group-hover:scale-105 transition-transform"
        style={light ? { background: '#ffffff', boxShadow: '0 6px 18px -4px rgba(0, 0, 0, 0.25)' } : undefined}
      >
        <svg viewBox="0 0 24 24" style={light ? { fill: '#dc2626' } : undefined}>
          <path d="M12 2s6 7.5 6 12a6 6 0 0 1-12 0c0-4.5 6-12 6-12z" />
        </svg>
      </span>
      <div className="logo-text leading-tight flex flex-col justify-center min-w-0">
        <div
          className={`font-extrabold text-[13px] min-[360px]:text-sm sm:text-base tracking-tight ${
            light ? 'text-white' : 'text-slate-900'
          }`}
        >
          CBE <span className={light ? 'text-red-100' : 'text-red-600'}>BloodConnect</span>
        </div>
        <div
          className={`hidden min-[480px]:block text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase ${
            light ? 'text-red-100/90' : 'text-slate-600'
          }`}
        >
          COIMBATORE BLOOD NETWORK
        </div>
      </div>
    </Link>
  )
}

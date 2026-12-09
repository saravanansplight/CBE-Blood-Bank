import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Database, X, RefreshCw, Link2 } from 'lucide-react'

export default function MongoStatusBadge() {
  const [dbState, setDbState] = useState(() => {
    try {
      const cached = sessionStorage.getItem('cbc_db_status')
      if (cached) return JSON.parse(cached)
    } catch (_) {}
    return {
      connected: false,
      type: 'loading',
      host: 'Connecting...',
      database: 'bloodconnect',
    }
  })
  const [showModal, setShowModal] = useState(false)

  const checkStatus = async () => {
    try {
      const res = await fetch('/api/db-status')
      if (res.ok) {
        const data = await res.json()
        setDbState(data)
        try { sessionStorage.setItem('cbc_db_status', JSON.stringify(data)) } catch (_) {}
      } else {
        setDbState((s) => ({ ...s, connected: false, type: 'error' }))
      }
    } catch (_) {
      setDbState((s) => ({ ...s, connected: false, type: 'error' }))
    }
  }

  useEffect(() => {
    checkStatus()
    const timer = setInterval(() => {
      if (!document.hidden) checkStatus()
    }, 60000)
    return () => clearInterval(timer)
  }, [])

  const isAtlas = dbState.connected && dbState.type === 'atlas'
  const isMemory = dbState.connected && dbState.type === 'in-memory'

  const modalContent = showModal ? (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 border border-slate-100 text-slate-800 relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 text-slate-400 hover:text-slate-600 p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pr-10">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isAtlas ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                  }`}
              >
                <Database className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-base sm:text-lg text-slate-900">MongoDB Connection</h3>
                <p className="text-xs text-slate-500">CBE BloodConnect Database Status</p>
              </div>
            </div>

            <div className="space-y-3 bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-200 text-xs">
              <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Status:</span>
                <span
                  className={`font-bold flex items-center gap-1.5 text-right ${isAtlas ? 'text-emerald-600' : isMemory ? 'text-amber-600' : 'text-rose-600'
                    }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${isAtlas ? 'bg-emerald-500' : isMemory ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                  />
                  {isAtlas
                    ? 'Connected to Atlas Cloud'
                    : isMemory
                      ? 'In-Memory Demo Mode'
                      : 'Disconnected'}
                </span>
              </div>

              <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Cluster Name:</span>
                <span className="font-semibold text-slate-700">CBB</span>
              </div>

              <div className="flex justify-between items-center gap-2 py-1 border-b border-slate-200">
                <span className="text-slate-500 font-medium">Database Name:</span>
                <span className="font-semibold text-slate-700">{dbState.database || 'bloodconnect'}</span>
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 py-1">
                <span className="text-slate-500 font-medium shrink-0">Host / Node:</span>
                <span className="font-mono text-slate-700 break-all sm:truncate sm:max-w-[200px]" title={dbState.host}>
                  {dbState.host}
                </span>
              </div>
            </div>

            <div className="mt-4 p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-xs text-emerald-900">
              <p className="font-semibold mb-1 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 shrink-0" /> How to connect to your Atlas cluster CBB:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-700">
                <li>In MongoDB Atlas, click <b>Connect</b> on cluster <b>CBB</b>.</li>
                <li>Choose <b>Drivers (Node.js)</b> and copy your connection string.</li>
                <li>Paste it in <code className="bg-white px-1 py-0.5 rounded border border-emerald-200">server/.env</code> as <code className="bg-white px-1 py-0.5 rounded border border-emerald-200">MONGODB_URI</code>.</li>
              </ol>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 justify-end">
              <button
                onClick={checkStatus}
                className="btn btn-ghost btn-sm text-xs font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh Status
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="btn btn-primary btn-sm text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
  ) : null

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 min-h-[34px] rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer shadow-sm hover:scale-105 shrink-0 ${isAtlas
            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
            : isMemory
              ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
              : 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
          }`}
        title="Click to view MongoDB Connection Details"
        aria-label="MongoDB Connection Status"
      >
        <span
          className={`w-2 h-2 rounded-full animate-pulse shrink-0 ${isAtlas ? 'bg-emerald-500' : isMemory ? 'bg-amber-500' : 'bg-rose-500'
            }`}
        />
        <Database className="w-3.5 h-3.5 hidden md:inline shrink-0" />
        <span className="hidden xl:inline">
          {isAtlas ? 'MongoDB Atlas' : isMemory ? 'Demo In-Memory' : 'MongoDB Offline'}
        </span>
        <span className="hidden min-[360px]:inline xl:hidden text-[11px]">
          {isAtlas ? 'Atlas' : isMemory ? 'Demo' : 'Offline'}
        </span>
        <span className="min-[360px]:hidden text-[10px]">
          DB
        </span>
      </button>

      {typeof document !== 'undefined' && createPortal(modalContent, document.body)}
    </>
  )
}

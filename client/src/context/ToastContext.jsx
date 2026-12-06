import { createContext, useContext, useCallback, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const remove = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const showToast = useCallback((message, type = 'info', duration = 3800) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => remove(id), duration)
  }, [remove])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {createPortal(
        <div id="toast-root">
          {toasts.map((t) => {
            const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertTriangle : Info
            const color = t.type === 'success' ? 'text-emerald-600' : t.type === 'error' ? 'text-red-600' : 'text-blue-600'
            return (
              <div key={t.id} className={`toast ${t.type} animate-slide-in`}>
                <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${color}`} />
                <div className="text-slate-700 font-medium">{t.message}</div>
              </div>
            )
          })}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

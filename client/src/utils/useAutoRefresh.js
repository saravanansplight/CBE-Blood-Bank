import { useEffect, useRef } from 'react'

// Keeps portal dashboards, notifications, and request details synced across open tabs.
export default function useAutoRefresh(fn, intervalMs = 20000) {
  const fnRef = useRef(fn)
  fnRef.current = fn

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) fnRef.current()
    }
    const timer = setInterval(refresh, intervalMs)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [intervalMs])
}

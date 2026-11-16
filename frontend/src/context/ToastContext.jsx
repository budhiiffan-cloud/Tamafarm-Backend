import { createContext, useCallback, useContext, useRef, useState } from 'react'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const id = useRef(0)

  const toast = useCallback((message, type = 'ok', duration = 3500) => {
    const key = ++id.current
    setItems((l) => [...l, { key, message, type }])
    setTimeout(() => {
      setItems((l) => l.filter((i) => i.key !== key))
    }, duration)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Pop up notification container di pojok kanan atas */}
      <div
        className="fixed top-6 right-6 z-[9999] flex w-[min(26rem,calc(100vw-2rem))] flex-col gap-3 pointer-events-none"
        role="status"
        aria-live="polite"
      >
        {items.map((i) => (
          <div
            key={i.key}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl p-4 shadow-xl border backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-top-4 ${
              i.type === 'error'
                ? 'border-red-200 bg-white/95 text-red-900 shadow-red-500/10'
                : i.type === 'info'
                ? 'border-blue-200 bg-white/95 text-blue-900 shadow-blue-500/10'
                : 'border-emerald-200 bg-white/95 text-emerald-900 shadow-emerald-500/10'
            }`}
          >
            <div
              className={`shrink-0 flex items-center justify-center w-7 h-7 rounded-xl text-sm font-bold ${
                i.type === 'error'
                  ? 'bg-red-100 text-red-600'
                  : i.type === 'info'
                  ? 'bg-blue-100 text-blue-600'
                  : 'bg-emerald-100 text-emerald-600'
              }`}
            >
              {i.type === 'error' ? '⚠️' : i.type === 'info' ? 'ℹ️' : '✓'}
            </div>
            <div className="flex-1 pt-0.5">
              <p className="text-xs font-semibold leading-relaxed">
                {i.message}
              </p>
            </div>
            <button
              onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}
              className="shrink-0 text-slate-400 hover:text-slate-700 text-sm font-bold px-1 rounded-md"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

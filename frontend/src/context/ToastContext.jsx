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
        className="fixed top-5 right-5 z-[9999] flex w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-2.5 pointer-events-none"
        role="status"
        aria-live="polite"
      >
        {items.map((i) => {
          const isError = i.type === 'error'
          const isInfo = i.type === 'info'

          return (
            <div
              key={i.key}
              className="pointer-events-auto flex items-center gap-3 rounded-xl bg-slate-900/95 text-white px-4 py-3 shadow-xl shadow-black/20 border border-slate-800/80 backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-top-2"
            >
              {/* Status Indicator */}
              <div
                className={`shrink-0 flex items-center justify-center w-6 h-6 rounded-lg text-xs font-bold ${
                  isError
                    ? 'bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/40'
                    : isInfo
                    ? 'bg-sky-500/20 text-sky-400 ring-1 ring-sky-500/40'
                    : 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40'
                }`}
              >
                {isError ? '✕' : isInfo ? 'ℹ' : '✓'}
              </div>

              {/* Message */}
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-[13px] font-medium text-slate-200 leading-snug">
                  {i.message}
                </p>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}
                className="shrink-0 text-slate-400 hover:text-white transition-colors text-xs p-1 rounded-md cursor-pointer"
                aria-label="Tutup notifikasi"
              >
                ✕
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

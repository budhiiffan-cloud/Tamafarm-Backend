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
              className={`pointer-events-auto flex items-center justify-between gap-3 rounded-lg bg-white text-slate-800 px-4 py-3 shadow-md border border-slate-200 border-l-4 transition-all duration-200 ${
                isError
                  ? 'border-l-rose-600'
                  : isInfo
                  ? 'border-l-slate-700'
                  : 'border-l-emerald-600'
              }`}
            >
              {/* Message */}
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-[13px] font-medium text-slate-800 leading-snug">
                  {i.message}
                </p>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}
                className="shrink-0 text-slate-400 hover:text-slate-700 transition-colors text-xs p-1 rounded cursor-pointer"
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

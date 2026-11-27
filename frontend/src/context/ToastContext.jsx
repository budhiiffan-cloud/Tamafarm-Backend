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
              className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl bg-emerald-50 text-emerald-900 px-4 py-3 shadow-sm border border-emerald-200 transition-all duration-200"
            >
              {/* Message */}
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-[13px] font-medium text-emerald-900 leading-snug">
                  {i.message}
                </p>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}
                className="shrink-0 text-emerald-700 hover:text-emerald-950 transition-colors text-xs p-1 rounded cursor-pointer"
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

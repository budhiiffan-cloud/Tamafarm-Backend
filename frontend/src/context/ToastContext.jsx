import { createContext, useCallback, useContext, useRef, useState } from 'react'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const id = useRef(0)

  const toast = useCallback((message, type = 'ok', duration = 3000) => {
    const key = ++id.current
    setItems((l) => [...l, { key, message, type }])
    setTimeout(() => {
      setItems((l) => l.filter((i) => i.key !== key))
    }, duration)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed top-5 right-5 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2.5 pointer-events-none" role="status" aria-live="polite">
        {items.map((i) => (
          <div
            key={i.key}
            className={`pointer-events-auto flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg transition-all animate-in fade-in slide-in-from-top-3 duration-300 ${
              i.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : i.type === 'info'
                ? 'border-blue-200 bg-blue-50 text-blue-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <span>{i.message}</span>
            <button
              onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}
              className="ml-3 font-bold opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

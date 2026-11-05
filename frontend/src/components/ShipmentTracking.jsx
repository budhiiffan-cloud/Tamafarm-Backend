import { useState } from 'react'
import { api } from '../lib/api'
import { orderHeaders } from '../lib/orders'
export default function ShipmentTracking({ code, token }) {
  const [tracking, setTracking] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function track() {
    setBusy(true); setError('')
    try { const r = await api.get(`/pesanan/${code}/lacak`, orderHeaders(token)); setTracking(r.data) }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  return <div className="mt-5 border-t border-slate-100 pt-4 space-y-3">
    <button type="button" onClick={track} disabled={busy} className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Melacak...' : 'Lacak Resi'}</button>
    {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    {tracking && <div className="space-y-3 text-xs"><p>Status kurir: <strong>{tracking.status || 'Belum tersedia'}</strong></p><p className="text-slate-500">Diperiksa: {new Date(tracking.checked_at).toLocaleString('id-ID')} · Data diperbarui maksimal setiap 5 menit.</p>
      {tracking.manifest.length ? <ol className="space-y-3 border-l-2 border-slate-200 pl-4">{tracking.manifest.map((event, i) => <li key={i}><p className="text-slate-500">{event.manifest_date} {event.manifest_time} · {event.city_name}</p><p className="font-semibold">{event.manifest_description}</p></li>)}</ol> : <p>Riwayat perjalanan belum tersedia dari kurir.</p>}
    </div>}
  </div>
}

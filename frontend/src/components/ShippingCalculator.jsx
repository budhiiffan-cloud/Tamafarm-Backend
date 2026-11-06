import { useState } from 'react'
import { api } from '../lib/api'
import { rupiah } from '../lib/format'

export default function ShippingCalculator({ onSelect }) {
  const [search, setSearch] = useState('')
  const [places, setPlaces] = useState([])
  const [destination, setDestination] = useState(null)
  const [weight, setWeight] = useState('1000')
  const [courier, setCourier] = useState('jne')
  const [rates, setRates] = useState([])
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  function invalidate() { setRates([]); setSelected(''); onSelect(null); setMessage('') }
  async function find() {
    invalidate(); setBusy(true); setPlaces([]); setDestination(null)
    try { const r = await api.get(`/pengiriman/tujuan?search=${encodeURIComponent(search)}`); setPlaces(r.data); if (!r.data.length) setMessage('Tujuan tidak ditemukan. Coba nama kelurahan atau kode pos.') }
    catch (e) { setMessage(e.message) } finally { setBusy(false) }
  }
  async function calculate() {
    invalidate(); setBusy(true)
    try { const r = await api.post('/pengiriman/ongkir', { destination: Number(destination.id), weight: Number(weight), courier }); setRates(r.data); if (!r.data.length) setMessage('Tidak ada layanan untuk tujuan ini. Ongkir dapat dikonfirmasi admin.') }
    catch (e) { setMessage(e.message) } finally { setBusy(false) }
  }
  return <section className="space-y-3 border-t border-slate-100 pt-5">
    <h3 className="font-bold text-sm">Estimasi Ongkos Kirim</h3>
    <p className="text-xs text-slate-500">Dari Perak Utara, Surabaya 60165. Estimasi berdasarkan berat paket termasuk kemasan; admin mengonfirmasi ongkir dan layanan yang menerima lobster hidup.</p>
    <fieldset disabled={busy} className="space-y-3 disabled:opacity-60">
      <label className="block text-xs font-semibold">Cari kelurahan / kode pos tujuan<input value={search} onChange={e => {setSearch(e.target.value); setDestination(null); setPlaces([]); invalidate()}} className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm" placeholder="Contoh: 60165 atau nama kelurahan" /></label>
      <button type="button" disabled={search.trim().length < 3} onClick={find} className="rounded-lg bg-slate-800 text-white px-4 py-2 text-xs disabled:opacity-40">Cari Tujuan</button>
      {places.length > 0 && <label className="block text-xs font-semibold">Pilih tujuan<select value={destination?.id || ''} onChange={e => {setDestination(places.find(p => String(p.id) === e.target.value)); invalidate()}} className="mt-1 w-full rounded-xl border p-3 text-sm"><option value="">Pilih kelurahan tujuan</option>{places.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label>}
      <label className="block text-xs font-semibold">Berat total termasuk kemasan (gram)<input type="number" min="1" max="1000000" value={weight} onChange={e => {setWeight(e.target.value); invalidate()}} className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm" /></label>
      <label className="block text-xs font-semibold">Kurir untuk estimasi<select value={courier} onChange={e => {setCourier(e.target.value); invalidate()}} className="mt-1 w-full rounded-xl border p-3 text-sm">{[['jne','JNE'],['jnt','J&T'],['sicepat','SiCepat'],['pos','POS'],['tiki','TIKI']].map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label>
      <button type="button" disabled={!destination || Number(weight) < 1 || Number(weight) > 1000000} onClick={calculate} className="rounded-lg bg-[#dc4c3e] text-white px-4 py-2 text-xs disabled:opacity-40">Cek Ongkir</button>
      {rates.map(rate => <label key={rate.id} className="flex gap-3 items-center rounded-xl border border-slate-200 p-3 text-xs"><input type="radio" name="shipping_rate" checked={selected === rate.id} onChange={() => {setSelected(rate.id); onSelect({...rate, destination_label: destination.label})}} /><span>{rate.courier.toUpperCase()} {rate.service} · <strong>{rupiah(rate.cost)}</strong><br />Estimasi waktu: {rate.etd || 'Belum tersedia'}</span></label>)}
    </fieldset>
    {busy && <p className="text-xs" role="status">Memeriksa layanan pengiriman...</p>}
    {message && <p role="status" className="text-xs text-amber-800">{message} Anda tetap dapat mengajukan pesanan dengan konfirmasi ongkir oleh admin.</p>}
  </section>
}

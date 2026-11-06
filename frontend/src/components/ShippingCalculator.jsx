import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import { rupiah } from '../lib/format'

export default function ShippingCalculator({ onSelect, defaultDestination = '', defaultWeight = '1000' }) {
  const [search, setSearch] = useState(defaultDestination)
  const [places, setPlaces] = useState([])
  const [destination, setDestination] = useState(null)
  const [weight, setWeight] = useState(defaultWeight)
  const [courier, setCourier] = useState('jne')
  const [rates, setRates] = useState([])
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  function invalidate() {
    setRates([])
    setSelected('')
    if (onSelect) onSelect(null)
    setMessage('')
  }

  async function calculateRates(targetDest, targetWeight = weight, targetCourier = courier) {
    if (!targetDest) return
    setBusy(true)
    setMessage('')
    try {
      const res = await api.post('/pengiriman/ongkir', {
        destination: Number(targetDest.id),
        weight: Number(targetWeight) || 1000,
        courier: targetCourier
      })
      const list = res.data || []
      setRates(list)
      if (!list.length) {
        setMessage('Layanan untuk kurir ini belum tersedia. Coba ganti kurir lain atau konfirmasi manual.')
      } else {
        const first = list[0]
        setSelected(first.id)
        if (onSelect) {
          onSelect({ ...first, destination_label: targetDest.label })
        }
      }
    } catch (err) {
      setMessage(err.message || 'Gagal menghitung tarif pengiriman.')
    } finally {
      setBusy(false)
    }
  }

  async function find() {
    const q = search.trim()
    if (!q || q.length < 3) return
    invalidate()
    setBusy(true)
    setPlaces([])
    setDestination(null)

    try {
      const r = await api.get(`/pengiriman/tujuan?search=${encodeURIComponent(q)}`)
      const list = r.data || []
      setPlaces(list)
      if (!list.length) {
        setMessage('Tujuan tidak ditemukan. Coba ketik nama kota, kecamatan, atau kode pos 5 digit.')
      } else if (list.length === 1) {
        const matched = list[0]
        setDestination(matched)
        await calculateRates(matched, weight, courier)
      }
    } catch (e) {
      setMessage(e.message || 'Gagal mencari lokasi tujuan.')
    } finally {
      setBusy(false)
    }
  }

  function handleSelectDestination(destId) {
    const found = places.find(p => String(p.id) === String(destId))
    setDestination(found || null)
    if (found) {
      calculateRates(found, weight, courier)
    } else {
      invalidate()
    }
  }

  function handleCourierChange(newCourier) {
    setCourier(newCourier)
    if (destination) {
      calculateRates(destination, weight, newCourier)
    }
  }

  function handleWeightChange(newWeight) {
    setWeight(newWeight)
    if (destination && Number(newWeight) > 0) {
      calculateRates(destination, newWeight, courier)
    }
  }

  return (
    <section className="space-y-3.5 border-t border-slate-100 pt-4">
      <div>
        <h3 className="font-bold text-sm text-slate-800">Estimasi Ongkos Kirim</h3>
        <p className="text-xs text-slate-500">
          Dari Perak Utara, Surabaya 60165. Perhitungan otomatis berdasarkan tujuan, berat kemasan, dan kurir.
        </p>
      </div>

      <fieldset disabled={busy} className="space-y-3 disabled:opacity-60">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Cari kelurahan / kota / kode pos tujuan
          </label>
          <div className="flex gap-2">
            <input
              value={search}
              onChange={e => {
                setSearch(e.target.value)
                setDestination(null)
                setPlaces([])
                invalidate()
              }}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  find()
                }
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-slate-800 focus:outline-none"
              placeholder="Contoh: 64111 atau Kediri atau Surabaya"
            />
            <button
              type="button"
              disabled={search.trim().length < 3 || busy}
              onClick={find}
              className="shrink-0 rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-700 disabled:opacity-40"
            >
              {busy ? 'Mencari...' : 'Cari Tujuan'}
            </button>
          </div>
        </div>

        {destination && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 flex items-start justify-between gap-2">
            <div>
              <p className="font-bold flex items-center gap-1.5 text-emerald-800">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
                Tujuan Terdeteksi:
              </p>
              <p className="mt-0.5 font-medium">{destination.label}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDestination(null)
                invalidate()
              }}
              className="text-emerald-700 hover:text-emerald-900 underline text-[11px] shrink-0"
            >
              Ganti
            </button>
          </div>
        )}

        {!destination && places.length > 1 && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pilih tujuan yang paling sesuai ({places.length} pilihan ditemukan):
            </label>
            <select
              value={destination?.id || ''}
              onChange={e => handleSelectDestination(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs focus:border-slate-800 focus:outline-none"
            >
              <option value="">-- Pilih kelurahan / kecamatan tujuan --</option>
              {places.map(p => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Berat total termasuk kemasan (gram)
            </label>
            <input
              type="number"
              min="1"
              max="1000000"
              value={weight}
              onChange={e => handleWeightChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-slate-800 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kurir untuk estimasi
            </label>
            <select
              value={courier}
              onChange={e => handleCourierChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-slate-800 focus:outline-none"
            >
              {[
                ['jne', 'JNE Express'],
                ['jnt', 'J&T Express'],
                ['sicepat', 'SiCepat'],
                ['pos', 'POS Indonesia'],
                ['tiki', 'TIKI']
              ].map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {destination && (
          <button
            type="button"
            disabled={!destination || Number(weight) < 1 || busy}
            onClick={() => calculateRates(destination, weight, courier)}
            className="rounded-xl bg-[#dc4c3e] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#c23b2e] disabled:opacity-40"
          >
            {busy ? 'Menghitung...' : 'Hitung Ulang Ongkir'}
          </button>
        )}

        {rates.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-slate-700">Pilihan Layanan Pengiriman:</p>
            <div className="space-y-2">
              {rates.map(rate => {
                const isChecked = selected === rate.id
                return (
                  <label
                    key={rate.id}
                    className={`flex items-center justify-between rounded-xl border p-3 text-xs cursor-pointer transition ${
                      isChecked
                        ? 'border-[#dc4c3e] bg-red-50/30 ring-1 ring-[#dc4c3e]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping_rate"
                        checked={isChecked}
                        onChange={() => {
                          setSelected(rate.id)
                          if (onSelect) {
                            onSelect({ ...rate, destination_label: destination?.label })
                          }
                        }}
                        className="text-[#dc4c3e] focus:ring-[#dc4c3e]"
                      />
                      <div>
                        <span className="font-bold text-slate-900">
                          {rate.courier.toUpperCase()} {rate.service}
                        </span>
                        <p className="text-slate-500 text-[11px]">
                          Estimasi: {rate.etd || '1-2 hari'}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-sm text-[#dc4c3e]">
                      {rupiah(rate.cost)}
                    </span>
                  </label>
                )
              })}
            </div>
          </div>
        )}
      </fieldset>

      {busy && (
        <p className="text-xs text-slate-600 animate-pulse flex items-center gap-1.5" role="status">
          <span className="inline-block w-2 h-2 rounded-full bg-slate-600 animate-ping"></span>
          Memeriksa layanan & tarif pengiriman...
        </p>
      )}

      {message && (
        <p role="status" className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 border border-amber-200">
          {message}
        </p>
      )}
    </section>
  )
}

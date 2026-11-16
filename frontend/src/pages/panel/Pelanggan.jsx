import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { rupiah } from '../../lib/format'
import { statusLabel } from '../../lib/orders'
import { PageHeader } from './PanelLayout'

export default function Pelanggan() {
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('semua')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [selected, setSelected] = useState(null)
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const loadCustomers = () => {
    let active = true
    setData(null)
    setError('')
    api.get(`/pengelolaan/pelanggan?page=${page}&q=${encodeURIComponent(q)}&status=${statusFilter}`)
      .then((res) => { if (active) setData(res.data) })
      .catch((err) => { if (active) setError(err.message) })
    return () => { active = false }
  }

  useEffect(() => {
    return loadCustomers()
  }, [page, q, statusFilter])

  useEffect(() => {
    if (!selected) return
    let active = true
    setOrders(null)
    setError('')
    api.get(`/pengelolaan/pelanggan/${selected.id_pelanggan}/pesanan`)
      .then((res) => { if (active) setOrders(res.data) })
      .catch((err) => { if (active) setError(err.message) })
    return () => { active = false }
  }, [selected])

  const toggleBlock = async (cust) => {
    const confirmText = cust.is_blocked
      ? `Buka blokir untuk pelanggan ${cust.nama}?`
      : `Blokir pelanggan ${cust.nama}? Pelanggan yang diblokir tidak dapat melakukan pesanan.`
    if (!window.confirm(confirmText)) return

    setBusy(true)
    setError('')
    try {
      const res = await api.post(`/pengelolaan/pelanggan/${cust.id_pelanggan}/toggle-block`)
      setMsg(res.message)
      setTimeout(() => setMsg(''), 3500)
      loadCustomers()
      if (selected?.id_pelanggan === cust.id_pelanggan) {
        setSelected((prev) => ({ ...prev, is_blocked: res.is_blocked }))
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const deleteCustomer = async (cust) => {
    if (!window.confirm(`Yakin ingin menghapus data pelanggan ${cust.nama}? Tindakan ini permanen.`)) return

    setBusy(true)
    setError('')
    try {
      const res = await api.del(`/pengelolaan/pelanggan/${cust.id_pelanggan}`)
      setMsg(res.message)
      setTimeout(() => setMsg(''), 3500)
      if (selected?.id_pelanggan === cust.id_pelanggan) {
        setSelected(null)
      }
      loadCustomers()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Pelanggan" subtitle="Data pelanggan, riwayat transaksi, serta pengelolaan status blokir." />

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex justify-between items-center">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-emerald-900 font-bold">×</button>
        </div>
      )}

      {error && <p role="alert" className="text-sm text-red-600 bg-red-50 p-3 rounded-xl border border-red-200">{error}</p>}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
        <div className="flex-1">
          <input
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:outline-none focus:border-slate-800"
            placeholder="Cari nama atau nomor HP..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); setSelected(null) }}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Filter Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); setSelected(null) }}
            className="rounded-xl border border-slate-200 bg-white p-3 text-sm focus:outline-none focus:border-slate-800"
          >
            <option value="semua">Semua Pelanggan</option>
            <option value="tunggakan">⚠️ Ada Tunggakan / Belum Lunas</option>
            <option value="diblokir">🚫 Sedang Diblokir</option>
            <option value="aktif">✅ Aktif (Tidak Diblokir)</option>
          </select>
        </div>
      </div>

      {!data && !error && <p className="text-sm text-slate-500">Memuat data pelanggan...</p>}

      {data && (
        <>
          <div className="overflow-x-auto rounded-2xl bg-white p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="p-3">Pelanggan</th>
                  <th className="p-3">Kontak & Alamat</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Pesanan</th>
                  <th className="p-3 text-center">Tunggakan</th>
                  <th className="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.data.map((c) => (
                  <tr key={c.id_pelanggan} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3 font-semibold text-slate-900">
                      {c.nama}
                      <span className="block text-xs font-normal text-slate-500 capitalize">
                        {c.tipe_pembeli.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="p-3 text-slate-700">
                      {c.no_hp}
                      <span className="block text-xs text-slate-400">
                        {c.alamat || '-'} · {c.negara || 'Indonesia'}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      {c.is_blocked ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                          🚫 Diblokir
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Aktif
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-center font-bold text-slate-800">
                      {c.jumlah_pesanan}
                    </td>
                    <td className="p-3 text-center">
                      {c.pesanan_belum_lunas > 0 ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          {c.pesanan_belum_lunas} Belum Lunas
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Nihil</span>
                      )}
                    </td>
                    <td className="p-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
                          onClick={() => setSelected(c)}
                        >
                          👁️ Riwayat
                        </button>
                        <button
                          disabled={busy}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            c.is_blocked
                              ? 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                              : 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                          }`}
                          onClick={() => toggleBlock(c)}
                        >
                          {c.is_blocked ? 'Buka Blokir' : 'Blokir'}
                        </button>
                        <button
                          disabled={busy}
                          className="px-2 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 hover:bg-red-600 hover:text-white text-slate-400 border border-slate-200 transition-colors cursor-pointer"
                          onClick={() => deleteCustomer(c)}
                          title="Hapus Pelanggan"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.data.length && (
              <p className="p-6 text-center text-sm text-slate-500">
                Tidak ada data pelanggan yang sesuai kriteria pencarian / filter.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between text-sm text-slate-600">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white font-medium disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span>
              Halaman <strong>{data.current_page}</strong> dari {data.last_page} · Total {data.total} pelanggan
            </span>
            <button
              disabled={page >= data.last_page}
              onClick={() => setPage(page + 1)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white font-medium disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </>
      )}

      {/* Modal / Detail Riwayat Pesanan Pelanggan */}
      {selected && (
        <section className="rounded-2xl bg-white p-6 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Riwayat Pesanan — {selected.nama}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {selected.no_hp} · Status Akun: {selected.is_blocked ? '🚫 Terblokir' : '✅ Aktif'}
              </p>
            </div>
            <button
              onClick={() => setSelected(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              Tutup
            </button>
          </div>

          {!orders && !error && <p className="text-sm text-slate-500">Memuat riwayat transaksi...</p>}
          {orders?.length === 0 && (
            <p className="text-sm text-slate-500 py-4 text-center">Belum ada riwayat pesanan untuk pelanggan ini.</p>
          )}

          {orders && orders.length > 0 && (
            <div className="divide-y divide-slate-100">
              {orders.map((o) => {
                const isUnpaid = !['lunas', 'ditolak', 'dibatalkan', 'menunggu_persetujuan'].includes(o.status_pesanan)
                return (
                  <div key={o.kode_pesanan} className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm">
                    <div>
                      <span className="font-mono font-bold text-slate-900">{o.kode_pesanan}</span>
                      <span className="text-xs text-slate-400 block">{o.tanggal}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        isUnpaid ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}>
                        {statusLabel(o.status_pesanan)}
                      </span>
                      <strong className="text-slate-900 font-bold">{rupiah(o.total)}</strong>
                      <Link
                        to={`/panel/pesanan`}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#0c1929] hover:bg-[#182638] text-white"
                      >
                        Buka Pesanan →
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

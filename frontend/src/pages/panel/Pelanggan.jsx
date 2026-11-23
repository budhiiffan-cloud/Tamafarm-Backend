import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { rupiah } from '../../lib/format'
import { statusLabel } from '../../lib/orders'
import { PageHeader } from './PanelLayout'
import { useToast } from '../../context/ToastContext'
import { ConfirmDialog } from '../../components/ui'

export default function Pelanggan() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('semua')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmModal, setConfirmModal] = useState(null)

  const loadCustomers = () => {
    let active = true
    setData(null)
    setError('')
    api.get(`/pengelolaan/pelanggan?page=${page}&q=${encodeURIComponent(q)}&status=${statusFilter}`)
      .then((res) => { if (active) setData(res.data) })
      .catch((err) => {
        if (active) {
          setError(err.message)
          toast(err.message, 'error')
        }
      })
    return () => { active = false }
  }

  useEffect(() => {
    return loadCustomers()
  }, [page, q, statusFilter])

  const toggleBlock = (cust) => {
    setConfirmModal({
      title: cust.is_blocked ? 'Buka Blokir Pelanggan' : 'Blokir Pelanggan',
      message: cust.is_blocked
        ? `Buka blokir untuk pelanggan ${cust.nama}? Pelanggan dapat kembali membuat pesanan.`
        : `Blokir pelanggan ${cust.nama}? Pelanggan yang diblokir tidak dapat melakukan checkout pesanan.`,
      confirmLabel: cust.is_blocked ? 'Buka Blokir' : 'Blokir Pelanggan',
      variant: cust.is_blocked ? 'primary' : 'warning',
      action: async () => {
        setBusy(true)
        try {
          const res = await api.post(`/pengelolaan/pelanggan/${cust.id_pelanggan}/toggle-block`)
          toast(res.message, 'ok')
          setConfirmModal(null)
          loadCustomers()
        } catch (err) {
          toast(err.message, 'error')
        } finally {
          setBusy(false)
        }
      },
    })
  }

  const deleteCustomer = (cust) => {
    setConfirmModal({
      title: 'Hapus Data Pelanggan',
      message: `Yakin ingin menghapus data pelanggan ${cust.nama}? Tindakan ini permanen.`,
      confirmLabel: 'Hapus Permanen',
      variant: 'danger',
      action: async () => {
        setBusy(true)
        try {
          const res = await api.del(`/pengelolaan/pelanggan/${cust.id_pelanggan}`)
          toast(res.message, 'ok')
          setConfirmModal(null)
          loadCustomers()
        } catch (err) {
          toast(err.message, 'error')
        } finally {
          setBusy(false)
        }
      },
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Pelanggan" subtitle="Data pelanggan, riwayat transaksi, serta pengelolaan status blokir." />

      {error && <p role="alert" className="text-sm text-red-600 bg-red-50 p-3 rounded-xl border border-red-200">{error}</p>}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
        <div className="flex-1">
          <input
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm focus:outline-none focus:border-slate-800"
            placeholder="Cari nama atau nomor HP..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1) }}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Filter Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="rounded-xl border border-slate-200 bg-white p-3 text-sm focus:outline-none focus:border-slate-800"
          >
            <option value="semua">Semua Pelanggan</option>
            <option value="tunggakan">Ada Tunggakan / Belum Lunas</option>
            <option value="diblokir">Sedang Diblokir</option>
            <option value="aktif">Aktif (Tidak Diblokir)</option>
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
                    <td className="p-3.5 font-semibold text-slate-900">
                      <span className="text-base font-bold text-slate-900 block leading-tight">{c.nama}</span>
                      <span className="block text-xs font-normal text-slate-500 capitalize mt-0.5">
                        {c.tipe_pembeli.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-700">
                      <span className="text-sm font-semibold text-slate-800 block">{c.no_hp}</span>
                      <span className="block text-xs text-slate-500 mt-0.5">
                        {c.alamat || '-'} · {c.negara || 'Indonesia'}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      {c.is_blocked ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                          <span>Diblokir</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                          <span>Aktif</span>
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-center text-base font-bold text-slate-900">
                      {c.jumlah_pesanan}
                    </td>
                    <td className="p-3.5 text-center">
                      {c.pesanan_belum_lunas > 0 ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          {c.pesanan_belum_lunas} Belum Lunas
                        </span>
                      ) : (
                        <span className="text-sm text-slate-500 font-medium">Nihil</span>
                      )}
                    </td>
                    <td className="p-3.5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          to={`/panel/pelanggan/${c.id_pelanggan}`}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer inline-flex items-center"
                        >
                          Riwayat
                        </Link>
                        <button
                          disabled={busy}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-xs ${
                            c.is_blocked
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-amber-500 hover:bg-amber-600 text-white'
                          }`}
                          onClick={() => toggleBlock(c)}
                        >
                          {c.is_blocked ? 'Buka Blokir' : 'Blokir'}
                        </button>
                        <button
                          disabled={busy}
                          className="p-1.5 px-2.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center"
                          onClick={() => deleteCustomer(c)}
                          title="Hapus Pelanggan"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6" />
                          </svg>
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

      {/* Modal Konfirmasi Pengganti Window.Confirm Browser */}
      <ConfirmDialog
        open={Boolean(confirmModal)}
        title={confirmModal?.title || ''}
        message={confirmModal?.message || ''}
        confirmLabel={confirmModal?.confirmLabel || 'Konfirmasi'}
        variant={confirmModal?.variant || 'danger'}
        busy={busy}
        onConfirm={() => confirmModal?.action()}
        onCancel={() => setConfirmModal(null)}
      />
    </div>
  )
}

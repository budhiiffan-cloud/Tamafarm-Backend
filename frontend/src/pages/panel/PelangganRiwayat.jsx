import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { rupiah } from '../../lib/format'
import { statusLabel } from '../../lib/orders'
import { PageHeader } from './PanelLayout'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { ConfirmDialog } from '../../components/ui'

export default function PelangganRiwayat() {
  const toast = useToast()
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cust, setCust] = useState(null)
  const [orders, setOrders] = useState([])
  const [busy, setBusy] = useState(false)
  const [confirmModal, setConfirmModal] = useState(null)

  const loadData = () => {
    setLoading(true)
    setError('')
    api
      .get(`/pengelolaan/pelanggan/${id}/pesanan`)
      .then((res) => {
        setCust(res.pelanggan || null)
        setOrders(res.data || [])
      })
      .catch((err) => {
        setError(err.message)
        toast(err.message, 'error')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [id])

  const toggleBlock = () => {
    if (!cust) return
    setConfirmModal({
      title: cust.is_blocked ? 'Buka Blokir Pelanggan' : 'Blokir Pelanggan',
      message: cust.is_blocked
        ? `Buka blokir untuk pelanggan ${cust.nama}? Pelanggan dapat kembali membuat pesanan.`
        : `Blokir pelanggan ${cust.nama}? Pelanggan yang diblokir tidak dapat melakukan checkout pesanan baru.`,
      confirmLabel: cust.is_blocked ? 'Buka Blokir' : 'Blokir Pelanggan',
      variant: cust.is_blocked ? 'primary' : 'warning',
      action: async () => {
        setBusy(true)
        try {
          const res = await api.post(`/pengelolaan/pelanggan/${cust.id_pelanggan}/toggle-block`)
          toast(res.message, 'ok')
          setCust((prev) => ({ ...prev, is_blocked: res.is_blocked }))
          setConfirmModal(null)
        } catch (err) {
          toast(err.message, 'error')
        } finally {
          setBusy(false)
        }
      },
    })
  }

  const deleteCustomer = () => {
    if (!cust) return
    setConfirmModal({
      title: 'Hapus Riwayat Pelanggan',
      message: `Yakin ingin menghapus seluruh data pelanggan ${cust.nama}? Tindakan ini permanen.`,
      confirmLabel: 'Hapus Permanen',
      variant: 'danger',
      action: async () => {
        setBusy(true)
        try {
          const res = await api.del(`/pengelolaan/pelanggan/${cust.id_pelanggan}`)
          toast(res.message || 'Pelanggan berhasil dihapus.', 'ok')
          setConfirmModal(null)
          navigate('/panel/pelanggan', { replace: true })
        } catch (err) {
          toast(err.message, 'error')
        } finally {
          setBusy(false)
        }
      },
    })
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Memuat data riwayat pelanggan...
      </div>
    )
  }

  if (error || !cust) {
    return (
      <div className="space-y-4">
        <Link
          to="/panel/pelanggan"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          ← Kembali ke Daftar Pelanggan
        </Link>
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>Gagal memuat data pelanggan. {error || 'Pelanggan tidak ditemukan.'}</p>
          <button type="button" onClick={loadData} className="mt-2 font-semibold underline cursor-pointer">
            Coba lagi
          </button>
        </div>
      </div>
    )
  }

  const initials = (cust.nama || 'Pelanggan')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

  return (
    <div className="space-y-6 pb-8">
      {/* Back button */}
      <div>
        <Link
          to="/panel/pelanggan"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors group cursor-pointer"
        >
          <svg
            className="transition-transform group-hover:-translate-x-1"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          <span>Kembali ke Daftar Pelanggan</span>
        </Link>
      </div>

      <PageHeader
        title={`Riwayat Pelanggan — ${cust.nama}`}
        subtitle="Rincian informasi profil pelanggan dan riwayat seluruh transaksi pesanan."
      />

      {error && (
        <p role="alert" className="text-sm text-red-600 bg-red-50 p-3 rounded-xl border border-red-200">
          {error}
        </p>
      )}

      {/* Profil Pelanggan Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center text-white font-extrabold text-xl shadow-xs shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">{cust.nama}</h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 capitalize">
                  {cust.tipe_pembeli?.replaceAll('_', ' ') || 'Perorangan'}
                </span>
                {cust.is_blocked ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    <span>Akun Diblokir</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>Akun Aktif</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  No. HP:{' '}
                  <strong className="text-slate-800 font-medium">{cust.no_hp || '-'}</strong>
                </span>
                <span>·</span>
                <span>
                  Alamat:{' '}
                  <strong className="text-slate-800 font-medium">
                    {cust.alamat || '-'}, {cust.negara || 'Indonesia'}
                  </strong>
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
            <button
              disabled={busy}
              onClick={toggleBlock}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                cust.is_blocked
                  ? 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
                  : 'bg-white hover:bg-amber-50 text-amber-700 border-amber-300'
              }`}
            >
              {cust.is_blocked ? 'Buka Blokir' : 'Blokir Pelanggan'}
            </button>
            <button
              disabled={busy}
              onClick={deleteCustomer}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-rose-50 hover:border-rose-300 text-rose-700 border border-rose-200 transition-colors cursor-pointer inline-flex items-center gap-1.5"
              title="Hapus Pelanggan"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2M10 11v6M14 11v6" />
              </svg>
              <span>Hapus</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabel Riwayat Pesanan */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
        <div className="p-5 pb-3 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Daftar Riwayat Transaksi</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Seluruh riwayat pesanan yang pernah dibuat oleh {cust.nama}.
            </p>
          </div>
          <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 border border-slate-200/60">
            <span className="text-slate-500">Total:</span>
            <span className="font-bold text-slate-900">{orders.length} Transaksi</span>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-400">
            Pelanggan ini belum memiliki riwayat pesanan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm divide-y divide-slate-100">
              <thead className="bg-slate-50/80 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Kode Pesanan</th>
                  <th className="px-6 py-4">Tanggal Transaksi</th>
                  <th className="px-6 py-4 text-center">Status Pesanan</th>
                  <th className="px-6 py-4 text-center">Penawaran</th>
                  <th className="px-6 py-4 text-right">Total Tagihan</th>
                  <th className="px-6 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {orders.map((o) => {
                  const isUnpaid = ![
                    'lunas',
                    'ditolak',
                    'dibatalkan',
                    'menunggu_persetujuan',
                  ].includes(o.status_pesanan)

                  const targetOrderPath =
                    user?.role === 'pemilik' ? '/panel/laporan' : `/panel/pesanan?q=${o.kode_pesanan}`

                  return (
                    <tr key={o.kode_pesanan} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-slate-900">
                        {o.kode_pesanan}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {o.tanggal || '-'}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                            isUnpaid
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {statusLabel(o.status_pesanan)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {o.status_penawaran ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 capitalize">
                            {o.status_penawaran}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-slate-900">
                        {rupiah(o.total)}
                      </td>
                      <td className="px-6 py-4 text-center whitespace-nowrap">
                        <Link
                          to={targetOrderPath}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0c1929] hover:bg-[#182638] text-white shadow-2xs active:scale-95 transition-all cursor-pointer"
                        >
                          <span>Buka Pesanan</span>
                          <span>→</span>
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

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

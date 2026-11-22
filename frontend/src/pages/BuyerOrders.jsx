import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../lib/useFetch'
import { guestOrders, rememberOrder, statusLabel } from '../lib/orders'
import { rupiah } from '../lib/format'

export default function BuyerOrders() {
  const { user, loading: authLoading } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCategory = searchParams.get('kategori') || ''
  const [page, setPage] = useState(1)
  const [category, setCategory] = useState(initialCategory)

  useEffect(() => {
    const qCat = searchParams.get('kategori') || ''
    if (qCat !== category) {
      setCategory(qCat)
      setPage(1)
    }
  }, [searchParams])

  const handleCategoryChange = (newCat) => {
    setCategory(newCat)
    setPage(1)
    if (newCat) {
      setSearchParams({ kategori: newCat })
    } else {
      setSearchParams({})
    }
  }

  const { data, loading, error, reload } = useFetch(user?.role === 'pelanggan' ? `/pembeli/pesanan?page=${page}&kategori=${category}` : null)
  const [code, setCode] = useState('')
  const [token, setToken] = useState('')
  const navigate = useNavigate()
  const guests = guestOrders()

  function track(event) {
    event.preventDefault()
    const normalized = code.trim().toUpperCase()
    if (token.trim()) rememberOrder(normalized, token.trim())
    navigate(`/pesanan/${encodeURIComponent(normalized)}`)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-100">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Pesanan Saya
          </h1>
          <p className="mt-1 text-sm text-slate-500 font-normal">
            Pantau status penawaran harga, pembayaran, dan pengiriman pesanan Anda.
          </p>
        </div>

        {user?.role === 'pelanggan' && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">Filter:</span>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-slate-800 shadow-2xs"
            >
              <option value="">Semua pesanan</option>
              <option value="aktif">Pesanan Aktif</option>
              <option value="selesai">Lunas</option>
              <option value="dibatalkan">Ditolak / Dibatalkan</option>
              <option value="tunggakan">⚠️ Belum Lunas (Tunggakan / Terblokir)</option>
            </select>
          </div>
        )}
      </div>

      {/* Grid 2 Kolom: Kiri Riwayat Pesanan, Kanan Lacak Pesanan dengan Kode */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Kolom Kiri: Daftar Riwayat Pesanan (8 Kolom) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            {user?.role === 'pelanggan' ? 'Daftar Riwayat Transaksi' : 'Pesanan Tamu di Browser'}
          </h2>

          {authLoading || (user?.role === 'pelanggan' && loading) ? (
            <div className="py-12 text-center text-sm text-slate-500">Memuat data pesanan...</div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-600">
              {error}
            </div>
          ) : user?.role === 'pelanggan' ? (
            <div className="space-y-4">
              {(category === 'tunggakan' || category === 'blokir') && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-3 shadow-2xs">
                  <span className="text-xl leading-none">⚠️</span>
                  <div>
                    <strong className="block font-bold text-sm text-amber-950 mb-0.5">Tagihan Belum Lunas Terdeteksi</strong>
                    <span>
                      Untuk dapat melakukan pemesanan baru, Anda harus menyelesaikan pelunasan pesanan di bawah ini terlebih dahulu. Klik pada pesanan untuk membuka halaman pembayaran pelunasan.
                    </span>
                  </div>
                </div>
              )}

              {data?.data?.length ? (
                data.data.map((order) => {
                  const isUnpaid = ['dp_dibayar', 'dikirim', 'menunggu_pelunasan', 'diterima'].includes(order.status_pesanan)
                  return (
                    <Link
                      key={order.kode_pesanan}
                      to={`/pesanan/${order.kode_pesanan}`}
                      className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:shadow-md transition-all group ${
                        isUnpaid ? 'border-amber-200 bg-amber-50/20' : 'border-slate-100'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900 group-hover:text-[#dc4c3e] transition-colors font-mono">
                            {order.kode_pesanan}
                          </p>
                          {isUnpaid && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              Belum Lunas
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500 capitalize">
                          Status: <span className="font-semibold text-slate-800">{statusLabel(order.status_pesanan)}</span>
                          {order.tanggal && <span className="text-slate-400 block sm:inline sm:ml-2">· {order.tanggal}</span>}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-slate-900 text-base">{rupiah(order.total)}</p>
                        <span className="text-xs text-[#dc4c3e] font-semibold mt-0.5 inline-block group-hover:underline">
                          {isUnpaid ? 'Bayar Pelunasan →' : 'Lihat Detail →'}
                        </span>
                      </div>
                    </Link>
                  )
                })
              ) : (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
                  Belum ada pesanan pada kategori ini.{' '}
                  <Link to="/produk" className="text-[#dc4c3e] font-semibold underline">
                    Pilih lobster dari katalog
                  </Link>
                </div>
              )}

              {data?.last_page > 1 && (
                <div className="flex gap-2 justify-center pt-4">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium disabled:opacity-40"
                  >
                    Sebelumnya
                  </button>
                  <button
                    disabled={page === data.last_page}
                    onClick={() => setPage(page + 1)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium disabled:opacity-40"
                  >
                    Berikutnya
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                Riwayat pesanan tamu tersimpan di browser ini:
              </p>
              {guests.length ? (
                guests.map((order) => (
                  <Link
                    key={order.code}
                    to={`/pesanan/${order.code}`}
                    className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:shadow-md transition-all font-semibold text-slate-900 group"
                  >
                    <span className="font-mono">{order.code}</span>
                    <span className="text-xs text-[#dc4c3e] group-hover:translate-x-1 transition-transform">Buka Pesanan →</span>
                  </Link>
                ))
              ) : (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
                  Belum ada pesanan tersimpan di browser ini.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Kolom Kanan: Lacak Pesanan dengan Kode (4 atau 5 Kolom) */}
        <div className="lg:col-span-5 xl:col-span-4">
          <form
            onSubmit={track}
            className="rounded-2xl border border-slate-100 bg-white p-6 sm:p-7 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4 sticky top-6"
          >
            <div>
              <span className="text-[11px] font-bold text-[#dc4c3e] uppercase tracking-wider block">Pencarian Cepat</span>
              <h2 className="text-base font-bold text-slate-900 mt-0.5">
                Lacak Pesanan dengan Kode
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Masukkan kode pesanan untuk langsung mengecek rincian transaksi atau pengiriman.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Pesanan</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                placeholder="Contoh: TF-82NFBEVVE3DZ"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-slate-800 focus:outline-none uppercase font-mono bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Token Akses Tamu (Opsional)</label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Masukkan token jika tanpa login"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm focus:border-slate-800 focus:outline-none bg-slate-50/50"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#0c1929] hover:bg-[#182638] py-3 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs active:scale-95"
            >
              Cari & Lihat Pesanan →
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

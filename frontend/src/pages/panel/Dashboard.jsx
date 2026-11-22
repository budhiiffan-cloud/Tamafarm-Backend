import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useFetch } from '../../lib/useFetch'
import { useAuth } from '../../context/AuthContext'
import { rupiah, qty } from '../../lib/format'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const ordersPath = user?.role === 'pemilik' ? '/panel/laporan' : '/panel/pesanan'
  const [periode, setPeriode] = useState('1bulan')
  const { data, loading, error, reload } = useFetch(`/pengelolaan/dashboard?periode=${periode}`)
  const [hoveredBar, setHoveredBar] = useState(null)

  if (error || (!loading && !data)) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p>Data dashboard gagal dimuat. {error}</p>
        <button type="button" onClick={reload} className="mt-2 font-semibold underline">Coba lagi</button>
      </div>
    )
  }

  if (loading || !data) {
    return <p role="status" className="text-sm text-slate-500">Memuat dashboard...</p>
  }

  const { ringkasan, penjualan_chart: chartData, produk_terlaris: produkTerlaris, pesanan_terbaru: pesananTerbaru } = data
  const totalChartSales = (chartData || []).reduce((acc, curr) => acc + (curr.total || 0), 0)

  const periodeLabel = {
    '1bulan': '1 Bulan Terakhir',
    '30hari': '1 Bulan Terakhir',
    'bulan_ini': 'Bulan Ini',
    'tahun_ini': 'Tahun Ini',
    'semua': 'Semua Periode',
  }[periode] || '1 Bulan Terakhir'

  return (
    <div className="space-y-7 pb-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500 font-normal">
            Selamat datang kembali, {user?.role === 'pemilik' ? 'Pemilik' : 'Admin'}.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Filter Periode */}
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
            <span className="text-xs font-semibold text-slate-500">Periode:</span>
            <select
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="1bulan">1 Bulan Terakhir</option>
              <option value="bulan_ini">Bulan Ini</option>
              <option value="tahun_ini">Tahun Ini</option>
              <option value="semua">Semua Periode</option>
            </select>
          </div>
          <div className="inline-flex items-center justify-center rounded-full bg-white px-5 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 shadow-2xs">
            {user?.role === 'pemilik' ? 'Pemilik' : 'Admin'}
          </div>
        </div>
      </div>

      {/* 4 KPI Cards in a Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        {/* Card 1 */}
        <Link
          to={ordersPath}
          className="group block rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
        >
          <span className="text-xs sm:text-[13px] font-medium text-slate-400 block">
            Pesanan Baru
          </span>
          <span className="mt-3 block text-3xl sm:text-[34px] font-extrabold tracking-tight text-slate-900 group-hover:text-[#dc4c3e] transition-colors">
            {ringkasan.pesanan_baru}
          </span>
        </Link>

        {/* Card 2 */}
        <Link
          to={ordersPath}
          className="group block rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
        >
          <span className="text-xs sm:text-[13px] font-medium text-slate-400 block">
            Menunggu Persetujuan
          </span>
          <span className="mt-3 block text-3xl sm:text-[34px] font-extrabold tracking-tight text-slate-900 group-hover:text-[#f59e0b] transition-colors">
            {ringkasan.menunggu_persetujuan}
          </span>
        </Link>

        {/* Card 3 */}
        <Link
          to={user?.role === 'pemilik' ? '/panel/laporan' : '/panel/penawaran'}
          className="group block rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
        >
          <span className="text-xs sm:text-[13px] font-medium text-slate-400 block">
            Penawaran Aktif
          </span>
          <span className="mt-3 block text-3xl sm:text-[34px] font-extrabold tracking-tight text-slate-900 group-hover:text-[#10b981] transition-colors">
            {ringkasan.penawaran_aktif}
          </span>
        </Link>

        {/* Card 4 */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <span className="text-xs sm:text-[13px] font-medium text-slate-400 block">
            Penjualan Bulan Ini
          </span>
          <span className="mt-3 block text-3xl sm:text-[34px] font-extrabold tracking-tight text-slate-900">
            {ringkasan.penjualan_bulan_ini}
          </span>
        </div>
      </div>

      {/* Two Column Layout: Chart & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Penjualan Sesuai Periode */}
        <div className="rounded-2xl border border-slate-100 bg-white p-7 shadow-[0_2px_10px_rgba(0,0,0,0.02)] lg:col-span-8 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Grafik Penjualan ({periodeLabel})
              </h2>
              {totalChartSales === 0 ? (
                <p className="text-xs text-slate-400 mt-0.5">Belum ada transaksi pada periode ini</p>
              ) : (
                <p className="text-xs text-slate-500 mt-0.5">Total omset: <strong className="text-slate-800">{rupiah(totalChartSales)}</strong></p>
              )}
            </div>
            {hoveredBar !== null && chartData[hoveredBar] && (
              <span className="text-xs font-semibold text-[#dc4c3e]">
                {chartData[hoveredBar].label}: {rupiah(chartData[hoveredBar].total)}
              </span>
            )}
          </div>

          {/* Bar Chart */}
          <div className="mt-6 flex h-72 sm:h-80 items-end justify-around px-2 sm:px-6">
            {(chartData || []).map((bar, idx) => {
              const isDense = (chartData || []).length > 14
              return (
                <div
                  key={bar.hari + idx}
                  className={`flex flex-1 flex-col items-center justify-end h-full ${
                    isDense ? 'px-0.5 sm:px-1 min-w-[18px] sm:min-w-[22px]' : 'px-2 sm:px-4 max-w-[140px]'
                  }`}
                  onMouseEnter={() => setHoveredBar(idx)}
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  {/* Bar capsule container */}
                  <div className={`relative flex w-full ${isDense ? 'max-w-[24px] sm:max-w-[32px]' : 'max-w-[56px]'} h-full items-end justify-center`}>
                    {/* Floating tooltip */}
                    {hoveredBar === idx && (
                      <div className="absolute -top-10 left-1/2 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-xl z-20 whitespace-nowrap">
                        {bar.label || bar.hari}: {rupiah(bar.total)}
                      </div>
                    )}

                    {/* Rounded capsule bar */}
                    {bar.tinggi_persen > 0 ? (
                      <div
                        style={{ height: `${bar.tinggi_persen}%` }}
                        className={`w-full ${isDense ? 'rounded-lg' : 'rounded-2xl'} bg-[#dc4c3e] transition-all duration-300 ${
                          hoveredBar === idx ? 'brightness-110 shadow-lg scale-y-[1.02]' : ''
                        }`}
                      />
                    ) : (
                      <div
                        className={`w-full ${isDense ? 'h-1.5' : 'h-2.5'} rounded-full transition-all duration-300 ${
                          hoveredBar === idx ? 'bg-slate-300' : 'bg-slate-100'
                        }`}
                      />
                    )}
                  </div>

                  {/* Day / Week label */}
                  <div className="mt-4 flex flex-col items-center text-center">
                    <span
                      className={`text-xs sm:text-sm font-bold ${
                        bar.total > 0 ? 'text-slate-900' : 'text-slate-600'
                      }`}
                    >
                      {bar.hari}
                    </span>
                    {bar.sub_label && (
                      <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 mt-0.5 whitespace-nowrap">
                        {bar.sub_label}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Column: Pesanan Terbaru */}
        <div className="rounded-2xl border border-slate-100 bg-white p-7 shadow-[0_2px_10px_rgba(0,0,0,0.02)] lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Pesanan Terbaru
              </h2>
              <Link
                to={ordersPath}
                className="text-xs font-medium text-slate-400 hover:text-slate-700 transition-colors"
              >
                Lihat semua
              </Link>
            </div>

            <div className="space-y-6">
              {pesananTerbaru.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-medium text-slate-400">Belum ada pesanan terbaru</p>
                  <p className="text-xs text-slate-400 mt-1">Transaksi yang masuk akan otomatis tampil di sini</p>
                </div>
              ) : (
                pesananTerbaru.map((order) => {
                  let colorClass = order.status_color || 'text-[#f59e0b]'

                  return (
                    <div
                      key={order.kode_pesanan}
                      onClick={() => navigate(ordersPath)}
                      className="flex items-center justify-between py-1 cursor-pointer group transition-all"
                    >
                      <span className="text-sm font-semibold text-slate-800 group-hover:text-[#dc4c3e] transition-colors font-mono">
                        {order.kode_pesanan}
                      </span>
                      <span className={`text-sm font-medium ${colorClass}`}>
                        {order.status_text}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <Link
              to={ordersPath}
              className="block text-center text-xs font-medium text-slate-400 hover:text-slate-600 transition-colors"
            >
              {user?.role === 'pemilik' ? 'Lihat laporan transaksi' : 'Kelola semua pesanan pelanggan'} →
            </Link>
          </div>
        </div>
      </div>

      {/* Row: Produk Paling Laris */}
      <div className="rounded-2xl border border-slate-100 bg-white p-7 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              🔥 Produk Paling Laris ({periodeLabel})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar lobster dan paket budidaya dengan volume penjualan tertinggi pada periode {periodeLabel}.
            </p>
          </div>
          <Link
            to={user?.role === 'pemilik' ? '/panel/laporan' : '/panel/produk'}
            className="text-xs font-semibold text-[#dc4c3e] hover:underline"
          >
            {user?.role === 'pemilik' ? 'Lihat Laporan Penjualan →' : 'Kelola Stok Produk →'}
          </Link>
        </div>

        {(!produkTerlaris || produkTerlaris.length === 0) ? (
          <div className="py-8 text-center text-sm text-slate-400">
            Belum ada penjualan produk pada periode {periodeLabel}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Peringkat</th>
                  <th className="px-4 py-3">Nama Produk Lobster</th>
                  <th className="px-4 py-3 text-center">Volume Terjual</th>
                  <th className="px-4 py-3 text-right">Total Pendapatan</th>
                  <th className="px-4 py-3 text-center">Kontribusi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {produkTerlaris.map((p, idx) => (
                  <tr key={p.nama_produk} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-700">
                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : idx === 2 ? '🥉 #3' : `#${idx + 1}`}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {p.nama_produk}
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-emerald-700">
                      {qty(p.total_terjual)} {p.satuan || ''}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900">
                      {rupiah(p.total_pendapatan)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-20 bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(5, p.persentase || 0))}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-500 w-10 text-right">
                          {p.persentase || 0}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

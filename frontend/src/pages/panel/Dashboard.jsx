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
          </div>

          {/* Line Chart */}
          {(!chartData || chartData.length === 0) ? (
            <div className="flex h-72 sm:h-80 items-center justify-center">
              <p className="text-sm text-slate-400">Tidak ada data untuk ditampilkan</p>
            </div>
          ) : (() => {
            const svgWidth = 700
            const svgHeight = 220
            const paddingX = chartData.length === 1 ? svgWidth / 2 : 45
            const paddingTop = 25
            const paddingBottom = 30
            const chartW = svgWidth - paddingX * 2
            const chartH = svgHeight - paddingTop - paddingBottom

            const points = chartData.map((bar, idx) => {
              const x = chartData.length === 1
                ? svgWidth / 2
                : paddingX + (idx / (chartData.length - 1)) * chartW
              const y = paddingTop + (1 - Math.max(0, Math.min(100, bar.tinggi_persen || 0)) / 100) * chartH
              return { x, y, bar, idx }
            })

            const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
            const areaD = points.length > 0
              ? `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${svgHeight - paddingBottom} L ${points[0].x.toFixed(1)} ${svgHeight - paddingBottom} Z`
              : ''

            return (
              <div className="mt-4 flex flex-col justify-end">
                {/* SVG Line Chart Container */}
                <div className="relative w-full h-56 sm:h-64">
                  {/* Floating Tooltip */}
                  {hoveredBar !== null && points[hoveredBar] && (
                    <div
                      className="absolute -translate-x-1/2 -translate-y-full pointer-events-none rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-2xl z-20 whitespace-nowrap transition-all duration-150 border border-slate-700/50"
                      style={{
                        left: `${(points[hoveredBar].x / svgWidth) * 100}%`,
                        top: `${(points[hoveredBar].y / svgHeight) * 100}%`,
                        marginTop: '-12px',
                      }}
                    >
                      <div className="font-bold text-slate-100">{points[hoveredBar].bar.label || points[hoveredBar].bar.hari}</div>
                      <div className="text-red-400 font-extrabold mt-0.5">{rupiah(points[hoveredBar].bar.total)}</div>
                    </div>
                  )}

                  <svg
                    viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                    className="w-full h-full overflow-visible"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="salesLineGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#dc4c3e" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#dc4c3e" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Grid lines */}
                    {[0, 0.33, 0.66, 1].map((pct, i) => {
                      const y = paddingTop + pct * chartH
                      return (
                        <line
                          key={i}
                          x1={paddingX}
                          y1={y}
                          x2={svgWidth - paddingX}
                          y2={y}
                          stroke="#f1f5f9"
                          strokeDasharray="4 4"
                          strokeWidth="1.2"
                        />
                      )
                    })}

                    {/* Shaded Area Under Line */}
                    {areaD && (
                      <path
                        d={areaD}
                        fill="url(#salesLineGrad)"
                        className="transition-all duration-300"
                      />
                    )}

                    {/* The Line */}
                    {pathD && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#dc4c3e"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="transition-all duration-300 drop-shadow-sm"
                      />
                    )}

                    {/* Guideline on Hover */}
                    {hoveredBar !== null && points[hoveredBar] && (
                      <line
                        x1={points[hoveredBar].x}
                        y1={paddingTop}
                        x2={points[hoveredBar].x}
                        y2={svgHeight - paddingBottom}
                        stroke="#dc4c3e"
                        strokeDasharray="3 3"
                        strokeWidth="1.5"
                        opacity="0.5"
                      />
                    )}

                    {/* Data Points */}
                    {points.map((p) => {
                      const isHovered = hoveredBar === p.idx
                      return (
                        <g key={p.idx} className="cursor-pointer">
                          {/* Invisible hover hitbox */}
                          <rect
                            x={p.x - 25}
                            y={0}
                            width={50}
                            height={svgHeight}
                            fill="transparent"
                            onMouseEnter={() => setHoveredBar(p.idx)}
                            onMouseLeave={() => setHoveredBar(null)}
                          />
                          {/* Outer pulse when hovered */}
                          {isHovered && (
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={12}
                              fill="#dc4c3e"
                              opacity="0.2"
                              className="animate-ping"
                            />
                          )}
                          {/* Point circle */}
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={isHovered ? 7 : 5}
                            fill="#ffffff"
                            stroke="#dc4c3e"
                            strokeWidth={isHovered ? 3.5 : 2.5}
                            className="transition-all duration-150"
                            onMouseEnter={() => setHoveredBar(p.idx)}
                            onMouseLeave={() => setHoveredBar(null)}
                          />
                        </g>
                      )
                    })}
                  </svg>
                </div>

                {/* X-Axis Labels */}
                <div className="relative w-full h-14 mt-2">
                  {points.map((p) => {
                    const isHovered = hoveredBar === p.idx
                    return (
                      <div
                        key={p.idx}
                        className="absolute -translate-x-1/2 flex flex-col items-center text-center cursor-pointer transition-colors duration-150"
                        style={{ left: `${(p.x / svgWidth) * 100}%` }}
                        onMouseEnter={() => setHoveredBar(p.idx)}
                        onMouseLeave={() => setHoveredBar(null)}
                      >
                        <span
                          className={`text-xs sm:text-sm font-bold whitespace-nowrap ${
                            isHovered
                              ? 'text-[#dc4c3e]'
                              : p.bar.total > 0
                              ? 'text-slate-900'
                              : 'text-slate-500'
                          }`}
                        >
                          {p.bar.hari}
                        </span>
                        {p.bar.sub_label && (
                          <span className={`text-[10px] sm:text-[11px] font-medium mt-0.5 whitespace-nowrap ${
                            isHovered ? 'text-slate-600' : 'text-slate-400'
                          }`}>
                            {p.bar.sub_label}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              🔥 Grafik Produk Paling Laris ({periodeLabel})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Visualisasi peringkat lobster dan paket budidaya dengan volume penjualan tertinggi pada periode {periodeLabel}.
            </p>
          </div>
          <Link
            to={user?.role === 'pemilik' ? '/panel/laporan' : '/panel/produk'}
            className="text-xs font-semibold text-[#dc4c3e] hover:underline whitespace-nowrap"
          >
            {user?.role === 'pemilik' ? 'Lihat Laporan Penjualan →' : 'Kelola Stok Produk →'}
          </Link>
        </div>

        {(!produkTerlaris || produkTerlaris.length === 0) ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Belum ada penjualan produk pada periode {periodeLabel}.
          </div>
        ) : (
          <div className="space-y-4">
            {(() => {
              const maxTerjual = Math.max(...produkTerlaris.map((p) => Number(p.total_terjual) || 0), 1)

              return produkTerlaris.map((p, idx) => {
                const terjual = Number(p.total_terjual) || 0
                const percent = Math.min(100, Math.max(6, Math.round((terjual / maxTerjual) * 100)))

                const badge =
                  idx === 0
                    ? { icon: '🥇', label: '#1', bg: 'bg-amber-100 text-amber-800 border-amber-300' }
                    : idx === 1
                    ? { icon: '🥈', label: '#2', bg: 'bg-slate-200 text-slate-800 border-slate-300' }
                    : idx === 2
                    ? { icon: '🥉', label: '#3', bg: 'bg-orange-100 text-orange-800 border-orange-300' }
                    : { icon: '', label: `#${idx + 1}`, bg: 'bg-slate-100 text-slate-600 border-slate-200' }

                return (
                  <div
                    key={p.nama_produk}
                    className="group rounded-xl border border-slate-100 p-4 transition-all duration-200 hover:border-slate-200 hover:shadow-xs bg-white"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                      {/* Nama Produk & Peringkat */}
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`inline-flex items-center justify-center rounded-lg border px-2 py-0.5 text-xs font-bold ${badge.bg}`}>
                          {badge.icon ? `${badge.icon} ${badge.label}` : badge.label}
                        </span>
                        <span className="font-bold text-slate-900 text-sm truncate">
                          {p.nama_produk}
                        </span>
                      </div>

                      {/* Detail Penjualan */}
                      <div className="flex items-center gap-3 text-xs sm:text-sm">
                        <span className="font-extrabold text-slate-900">
                          {qty(p.total_terjual)} {p.satuan || ''}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="font-mono font-semibold text-slate-700">
                          {rupiah(p.total_pendapatan)}
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          {p.persentase || 0}% omset
                        </span>
                      </div>
                    </div>

                    {/* Batang Grafik Bar Horizontal */}
                    <div className="relative h-4 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        style={{ width: `${percent}%` }}
                        className="h-full rounded-full bg-[#dc4c3e] transition-all duration-500 group-hover:brightness-110"
                      />
                    </div>
                  </div>
                )
              })
            })()}
          </div>
        )}
      </div>
    </div>
  )
}

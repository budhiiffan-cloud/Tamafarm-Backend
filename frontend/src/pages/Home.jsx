import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../lib/useFetch'
import { AboutSection } from './About'

export function Recommendations() {
  const { user } = useAuth()
  const popular = useFetch('/produk-terlaris')
  const personal = useFetch(user?.role === 'pelanggan' ? `/pembeli/produk-sering-dibeli?akun=${user.id_user}` : null)

  return (
    <div className="space-y-12">
      {/* Rekomendasi Terlaris */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#dc4c3e]">
              Pilihan Populer
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 tracking-tight">
              Produk Terlaris Minggu Ini
            </h2>
            <p className="mt-1 text-sm text-slate-500 font-normal">
              Pilihan lobster konsumsi dan paket budidaya yang paling sering dipesan pelanggan.
            </p>
          </div>
          <Link
            to="/produk"
            className="text-xs font-semibold text-[#dc4c3e] hover:text-[#c93f31] flex items-center gap-1 group shrink-0"
          >
            <span>Lihat Semua Katalog</span>
            <span className="group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
        </div>

        {popular.loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Memuat produk rekomendasi...</div>
        ) : popular.error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-600">
            {popular.error}
          </div>
        ) : popular.data?.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popular.data.map((p) => (
              <ProductCard key={p.id_produk} produk={p} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
            Belum ada riwayat pesanan untuk menampilkan rekomendasi terlaris.
          </div>
        )}
      </section>

      {/* Produk Sering Dibeli (Khusus Pelanggan Login) */}
      {user?.role === 'pelanggan' && personal.data?.length > 0 && (
        <section className="space-y-6">
          <div className="border-b border-slate-200/80 pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Riwayat Anda
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 tracking-tight">
              Sering Anda Beli
            </h2>
            <p className="mt-1 text-sm text-slate-500 font-normal">
              Pesan kembali ukuran atau paket favorit dari transaksi sebelumnya.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {personal.data.map((p) => (
              <ProductCard key={p.id_produk} produk={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default function Home() {
  const location = useLocation()

  useEffect(() => {
    if (location.hash === '#tentang') {
      const el = document.getElementById('tentang')
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 100)
      }
    }
  }, [location.hash])

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a1726] via-[#102339] to-[#0c1929] px-6 py-14 sm:px-12 sm:py-20 text-white shadow-xl shadow-slate-900/10">
        {/* Subtle background glow effect */}
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-red-600/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-1 text-xs font-semibold text-red-300">
            <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />
            <span>Budidaya & Pembibitan Lobster Air Tawar Surabaya</span>
          </div>

          <h1 className="mt-6 text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Lobster Air Tawar Segar Langsung dari Tambak
          </h1>

          <p className="mt-5 text-sm sm:text-base text-slate-300 leading-relaxed font-normal max-w-2xl">
            Melayani pasokan rutin restoran, kebutuhan konsumsi keluarga, serta bibit indukan unggul bergaransi hidup. Kualitas air terkontrol untuk daging lobster manis, padat, dan tanpa bau lumpur.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/produk"
              className="inline-flex items-center gap-2 rounded-xl bg-[#dc4c3e] hover:bg-[#c93f31] active:bg-[#b83325] active:scale-95 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-red-950/20 transition-all duration-200 cursor-pointer"
            >
              <span>Jelajahi Produk</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>

            <Link
              to="/konsultasi"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-white/5 hover:bg-white/10 active:scale-95 px-6 py-3.5 text-sm font-semibold text-slate-200 hover:text-white transition-all duration-200 cursor-pointer"
            >
              <span>Konsultasi Pemesanan</span>
            </Link>
          </div>

          {/* Trust Highlights */}
          <div className="mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-emerald-400">
                ✓
              </div>
              <span>Garansi Hidup Sampai Tujuan</span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-blue-400">
                ✓
              </div>
              <span>Air Bersih Bebas Bau Lumpur</span>
            </div>
            <div className="flex items-center gap-2.5 col-span-2 sm:col-span-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-amber-400">
                ✓
              </div>
              <span>Kirim Cepat & Luar Kota</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Layanan Utama */}
      <section className="grid gap-6 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#dc4c3e] mb-4">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="m4.93 4.93 4.24 4.24" />
              <path d="m14.83 9.17 4.24-4.24" />
              <path d="m14.83 14.83 4.24 4.24" />
              <path d="m9.17 14.83-4.24 4.24" />
            </svg>
          </div>
          <h3 className="font-bold text-lg text-slate-900">Lobster Konsumsi Segar</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed font-normal">
            Pilihan ukuran 10–12 ekor/kg dan 7–8 ekor/kg untuk kebutuhan kuliner rumah tangga, katering, hingga pasokan restoran reguler.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mb-4">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
          </div>
          <h3 className="font-bold text-lg text-slate-900">Paket Kemitraan & Bibit</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed font-normal">
            Tersedia indukan bertelur pilihan, pakan bernutrisi, dan panduan lengkap bagi Anda yang ingin memulai budidaya lobster air tawar.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-4">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </div>
          <h3 className="font-bold text-lg text-slate-900">Konsultasi Sebelum Memesan</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed font-normal">
            Diskusikan kebutuhan ukuran, kapasitas pengiriman, jadwal panen, atau estimasi ongkir bersama pengelola tambak kami.
          </p>
        </div>
      </section>

      {/* Rekomendasi Produk */}
      <Recommendations />

      {/* Profil Usaha & Lokasi Tambak (Tentang Kami Terintegrasi) */}
      <AboutSection />
    </div>
  )
}

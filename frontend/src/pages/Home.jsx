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
      <section className="space-y-5">
        <h2 className="text-2xl font-bold">Rekomendasi Produk Terlaris</h2>
        <p className="text-sm text-slate-500">Pilihan pelanggan berdasarkan jumlah pesanan yang sudah dibayar.</p>
        {popular.loading ? (
          <p>Memuat rekomendasi...</p>
        ) : popular.error ? (
          <p role="alert">{popular.error}</p>
        ) : popular.data?.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popular.data.map(p => <ProductCard key={p.id_produk} produk={p} />)}
          </div>
        ) : (
          <p className="text-slate-500">Belum ada riwayat penjualan untuk rekomendasi.</p>
        )}
      </section>
      {user?.role === 'pelanggan' && personal.data?.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-2xl font-bold">Sering Anda Beli</h2>
          <p className="text-sm text-slate-500">Pesan kembali produk favorit dari riwayat pembelian Anda.</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {personal.data.map(p => <ProductCard key={p.id_produk} produk={p} />)}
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
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-14">
      {/* Hero Section */}
      <section className="rounded-3xl bg-[#0c1929] px-7 py-16 sm:px-12 text-white">
        <p className="text-sm uppercase tracking-widest text-red-300">Selamat datang di Tama Farm</p>
        <h1 className="mt-5 max-w-3xl text-4xl sm:text-5xl font-extrabold leading-tight">
          Dari budidaya kami,<br />untuk kebutuhan Anda.
        </h1>
        <p className="mt-6 max-w-xl text-slate-300 leading-relaxed">
          Temukan lobster air tawar untuk konsumsi, kebutuhan restoran, dan langkah awal budidaya Anda. Konsultasikan kebutuhan sebelum memesan.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link to="/produk" className="rounded-xl bg-[#dc4c3e] px-6 py-3 font-semibold text-white hover:bg-[#c93f31] transition-colors">
            Jelajahi Produk
          </Link>
        </div>
      </section>

      {/* Keunggulan Singkat */}
      <section className="grid gap-5 sm:grid-cols-3">
        {[
          ['Lobster konsumsi', 'Pilihan ukuran untuk hidangan keluarga dan kebutuhan restoran.'],
          ['Mulai budidaya', 'Temukan paket kemitraan sesuai kebutuhan usaha Anda.'],
          ['Konsultasi sebelum membeli', 'Diskusikan kebutuhan produk dan pengiriman bersama tim kami.']
        ].map(([title, text]) => (
          <div key={title} className="rounded-2xl bg-white border border-slate-100 p-6 shadow-xs">
            <h2 className="font-bold text-lg">{title}</h2>
            <p className="mt-3 text-sm text-slate-500">{text}</p>
          </div>
        ))}
      </section>

      {/* Rekomendasi Produk */}
      <Recommendations />

      {/* Bagian Tentang Kami Terintegrasi di Beranda */}
      <AboutSection />
    </div>
  )
}

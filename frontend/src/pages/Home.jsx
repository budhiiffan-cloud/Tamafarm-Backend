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
      {/* Hero Section: Split Layout Otentik & Segar */}
      <section className="rounded-3xl border border-slate-800 bg-[#0e1726] p-6 sm:p-10 text-white shadow-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Kolom Kiri: Informasi Inti Tambak */}
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold tracking-wider uppercase text-[#dc4c3e]">
              Tambak Budidaya Surabaya • Cherax Quadricarinatus
            </span>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Lobster Air Tawar Segar Langsung dari Kolam Tambak
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
              Diternak di kolam air tawar Perak Utara, Surabaya. Setiap pesanan disortir berdasarkan gramatur timbangan dan dikarantina air bersih sebelum dikemas hidup dalam box berinsulasi. Daging lobster lebih manis, kenyal, dan bersih tanpa bau lumpur.
            </p>

            {/* 3 Spesifikasi Tambak Nyata */}
            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-slate-800 text-xs">
              <div className="rounded-xl border border-slate-800 bg-white/5 p-3">
                <span className="font-bold text-white block">Timbangan Terbuka</span>
                <span className="text-slate-400 mt-0.5 block">Gramatur akurat mulai 30g hingga 200g+</span>
              </div>
              <div className="rounded-xl border border-slate-800 bg-white/5 p-3">
                <span className="font-bold text-white block">Karantina Bersih</span>
                <span className="text-slate-400 mt-0.5 block">Air mengalir bebas endapan lumpur</span>
              </div>
              <div className="rounded-xl border border-slate-800 bg-white/5 p-3">
                <span className="font-bold text-white block">Garansi Hidup</span>
                <span className="text-slate-400 mt-0.5 block">Packing semi-basah tahan kirim luar kota</span>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Spotlight Produk Nyata */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-4 shadow-lg backdrop-blur-xs space-y-3">
              <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-slate-800">
                <img
                  src="/storage/produk/lobster mutiara.png"
                  alt="Lobster Air Tawar Tama Farm"
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = '/storage/produk/istockphoto-1028870058-612x612.jpg'
                  }}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
                <span className="absolute top-3 left-3 rounded-md bg-emerald-600/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs backdrop-blur-xs">
                  ✓ Kondisi Hidup & Segar
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Asal: Perak Utara, Surabaya</span>
                  <span className="font-semibold text-slate-300">Siap Kirim Hari Ini</span>
                </div>
                <p className="font-bold text-white text-sm">
                  Lobster Air Tawar Pilihan Konsumsi & Indukan
                </p>
                <p className="text-xs text-slate-400 leading-normal">
                  Tersedia ukuran konsumsi restoran, bibit unggul, serta paket lengkap untuk kemitraan budidaya pemula.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Panduan Ukuran & Rekomendasi Penggunaan */}
      <section className="space-y-6">
        <div className="border-b border-slate-200/80 pb-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#dc4c3e]">
            Panduan Pembelian
          </span>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900 tracking-tight">
            Pilihan Ukuran & Karakteristik Lobster
          </h2>
          <p className="mt-1 text-sm text-slate-500 font-normal">
            Pilih ukuran yang paling sesuai dengan kebutuhan olahan dapur, sajian restoran, atau rencana budidaya Anda.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs hover:border-slate-300 transition-all">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
              Small (30–50g)
            </span>
            <p className="text-xs text-slate-400 mt-2">Isi: ±20–25 ekor / kg</p>
            <h3 className="mt-1 font-bold text-slate-900 text-sm">Goreng Krispi & Menu Hemat</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed font-normal">
              Ukuran ideal untuk olahan goreng tepung renyah, saus tiram, atau paket hemat sajian katering. Cangkang renyah dan bumbu meresap sempurna.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs hover:border-slate-300 transition-all">
            <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-bold text-[#dc4c3e]">
              Medium (50–80g)
            </span>
            <p className="text-xs text-slate-400 mt-2">Isi: ±12–16 ekor / kg</p>
            <h3 className="mt-1 font-bold text-slate-900 text-sm">Porsi Favorit Restoran</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed font-normal">
              Standar paling banyak dipesan resto seafood dan cafe. Daging padat manis, sangat pas untuk dibakar madu, lada hitam, atau saus padang.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs hover:border-slate-300 transition-all">
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
              Large & Jumbo (80–150g+)
            </span>
            <p className="text-xs text-slate-400 mt-2">Isi: ±6–11 ekor / kg</p>
            <h3 className="mt-1 font-bold text-slate-900 text-sm">Daging Tebal & Pesta Spesial</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed font-normal">
              Daging capit dan ekor sangat tebal, juicy, dan mewah. Pilihan utama untuk hidangan makan malam spesial, pesta keluarga, dan jamuan tamu.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs hover:border-slate-300 transition-all">
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
              Bibit & Paket Kemitraan
            </span>
            <p className="text-xs text-slate-400 mt-2">Bibit 2–3 inch & Indukan Siap Pijah</p>
            <h3 className="mt-1 font-bold text-slate-900 text-sm">Pemula & Peternak Budidaya</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed font-normal">
              Indukan unggul bergaransi hidup lengkap dengan pakan starter dan bimbingan cara budidaya di lahan terbatas maupun kolam terpal.
            </p>
          </div>
        </div>
      </section>

      {/* Alur Penanganan & Garansi Hidup */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#dc4c3e]">
            Standar Penanganan
          </span>
          <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Bagaimana Kami Menjaga Kualitas Lobster Sampai ke Dapur Anda
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 font-normal">
            Tiga tahapan wajib sebelum setiap paket lobster diberangkatkan dari tambak kami.
          </p>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <div className="space-y-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
              01
            </span>
            <h3 className="font-bold text-slate-900 text-sm">Penyortiran Gramatur</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Lobster dipilah manual dengan timbangan digital agar ukuran seragam dan bobot pesanan sesuai tanpa perkiraan kasar.
            </p>
          </div>

          <div className="space-y-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
              02
            </span>
            <h3 className="font-bold text-slate-900 text-sm">Karantina Air Mengalir</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Dibersihkan di kolam karantina beraerasi kuat selama 24 jam untuk memastikan saluran cerna bersih dan daging bebas aroma lumpur.
            </p>
          </div>

          <div className="space-y-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
              03
            </span>
            <h3 className="font-bold text-slate-900 text-sm">Packing Styrofoam Dingin</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Dikemas dalam box styrofoam berinsulasi dengan media lembap dan pendingin suhu agar lobster dalam kondisi hibernasi aman sampai tujuan.
            </p>
          </div>
        </div>
      </section>

      {/* Rekomendasi Produk */}
      <Recommendations />

      {/* Profil Usaha & Lokasi Tambak (Tentang Kami Terintegrasi) */}
      <AboutSection />
    </div>
  )
}

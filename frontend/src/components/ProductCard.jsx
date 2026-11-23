import { useState } from 'react'
import { Link } from 'react-router-dom'
import { dollar, qty, rupiah, getGambarUrl } from '../lib/format'

export function ProductImage({ produk, className = '' }) {
  const [hasError, setHasError] = useState(false)
  const imageUrl = getGambarUrl(produk?.gambar_url)

  return imageUrl && !hasError ? (
    <img
      src={imageUrl}
      alt={produk.nama_produk}
      loading="lazy"
      onError={() => setHasError(true)}
      className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${className}`}
    />
  ) : (
    <div className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 p-1 text-center h-full w-full ${className}`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-slate-300">
        <path d="m21 16-4-4a2 2 0 0 0-2.8 0L4 22" />
        <circle cx="9" cy="9" r="2" />
        <rect width="18" height="18" x="3" y="3" rx="2" />
      </svg>
      <span className="text-[10px] font-medium leading-none mt-0.5">Foto Produk</span>
    </div>
  )
}

export default function ProductCard({ produk }) {
  const habis = Number(produk.stok) <= 0
  const Card = habis ? 'div' : Link
  const unit = produk.satuan === 'kg' ? '/ kg' : '/ paket'

  return (
    <Card
      aria-disabled={habis || undefined}
      to={habis ? undefined : `/produk/${produk.id_produk}`}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition-all duration-200 ${
        habis
          ? 'opacity-70 cursor-not-allowed shadow-none'
          : 'hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/60 cursor-pointer'
      }`}
    >
      {/* Image Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <ProductImage produk={produk} />

        {/* Category Badge */}
        {produk.kategori?.nama_kategori && (
          <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shadow-xs backdrop-blur-xs">
            {produk.kategori.nama_kategori}
          </span>
        )}

        {/* Best Seller Badge */}
        {produk.is_best_seller && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-md">
            <span>★</span> Best Seller
          </span>
        )}

        {/* Stock Badge */}
        {habis ? (
          <span className="absolute top-3 right-3 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
            Habis
          </span>
        ) : (
          <span className="absolute top-3 right-3 rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 shadow-xs">
            Stok {qty(produk.stok)} {produk.satuan}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div>
          <h3 className="text-base font-bold text-slate-900 group-hover:text-[#dc4c3e] transition-colors leading-snug line-clamp-2">
            {produk.nama_produk}
          </h3>
          {produk.ukuran && (
            <p className="mt-1 text-xs text-slate-500 font-medium">
              Ukuran: <span className="text-slate-700 font-semibold">{produk.ukuran}</span>
            </p>
          )}
        </div>

        {/* Price & Unit */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
          <div>
            <span className="text-xs text-slate-400 block font-normal">Harga</span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-extrabold text-slate-900">
                {rupiah(produk.harga)}
              </span>
              <span className="text-xs font-medium text-slate-500">{unit}</span>
            </div>
            {produk.harga_usd != null && (
              <p className="text-[11px] text-slate-400 mt-0.5">
                {dollar(produk.harga_usd)} {unit}
              </p>
            )}
          </div>

          {habis ? (
            <span className="rounded-xl bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-400">
              Stok Habis
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#dc4c3e] group-hover:bg-[#c93f31] active:scale-95 px-3.5 py-2 text-xs font-bold text-white shadow-xs group-hover:shadow-md transition-all duration-200">
              <span>Pesan</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:translate-x-1 transition-transform">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </span>
          )}
        </div>
      </div>
    </Card>
  )
}

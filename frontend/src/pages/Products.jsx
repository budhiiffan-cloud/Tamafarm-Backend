import { useState } from 'react'
import ProductCard from '../components/ProductCard'
import { useFetch } from '../lib/useFetch'

export default function Products() {
  const { data, loading, error } = useFetch('/produk')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [showOutOfStock, setShowOutOfStock] = useState(false)

  const filtered = (data || []).filter(
    (p) =>
      p.nama_produk.toLowerCase().includes(search.toLowerCase()) &&
      (!type || p.satuan === type)
  )

  const availableProducts = filtered.filter((p) => Number(p.stok) > 0)
  const outOfStockProducts = filtered.filter((p) => Number(p.stok) <= 0)

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <header>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Produk Tama Farm
        </h1>
        <p className="mt-2 text-sm text-slate-500 max-w-2xl font-normal">
          Pilihan lobster air tawar konsumsi berkualitas tinggi dan paket kemitraan budidaya langsung dari tambak.
        </p>
      </header>

      {/* Filter and Search Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            aria-label="Cari produk"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk atau ukuran..."
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:border-slate-800 focus:outline-none shadow-2xs"
          />
        </div>
        <select
          aria-label="Jenis produk"
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:border-slate-800 focus:outline-none shadow-2xs font-medium text-slate-700"
        >
          <option value="">Semua Kategori</option>
          <option value="kg">Lobster Konsumsi (per kg)</option>
          <option value="paket">Paket Budidaya / Kemitraan</option>
        </select>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">
          <div className="w-8 h-8 border-3 border-slate-200 border-t-slate-800 rounded-full animate-spin mx-auto mb-3"></div>
          Memuat katalog produk...
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-600">
          {error}
        </div>
      ) : filtered.length ? (
        <div className="space-y-10">
          {/* Produk yang Tersedia */}
          {availableProducts.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {availableProducts.map((p) => (
                <ProductCard key={p.id_produk} produk={p} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Semua produk yang cocok dengan pencarian saat ini sedang habis stok.
            </div>
          )}

          {/* Bagian Bawah: Produk Habis (Dropdown / Collapsible) */}
          {outOfStockProducts.length > 0 && (
            <div className="pt-6 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => setShowOutOfStock((prev) => !prev)}
                className="flex items-center justify-between w-full rounded-2xl border border-slate-200 bg-slate-50/80 hover:bg-slate-100/90 px-5 py-4 text-left transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 text-slate-700 text-base font-bold">
                    📦
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        Produk Sedang Habis
                      </span>
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                        {outOfStockProducts.length}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {showOutOfStock
                        ? 'Klik untuk menyembunyikan daftar produk habis'
                        : 'Klik untuk melihat produk yang saat ini menunggu panen/restock'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-bold text-slate-600 group-hover:text-slate-900 transition-colors">
                  <span>{showOutOfStock ? 'Sembunyikan' : 'Tampilkan'}</span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`transition-transform duration-300 ${showOutOfStock ? 'rotate-180' : ''}`}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>
              </button>

              {/* Grid Produk Habis yang terbuka jika di-klik */}
              {showOutOfStock && (
                <div className="mt-6 space-y-3">
                  <p className="text-xs text-slate-400 font-medium">
                    * Produk di bawah ini sedang menunggu masa panen atau restock tambak berikutnya.
                  </p>
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {outOfStockProducts.map((p) => (
                      <ProductCard key={p.id_produk} produk={p} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Tidak ada produk yang cocok dengan pencarian Anda.
        </div>
      )}
    </div>
  )
}

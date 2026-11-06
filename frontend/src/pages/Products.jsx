import { useState } from 'react'
import ProductCard from '../components/ProductCard'
import { useFetch } from '../lib/useFetch'

export default function Products() {
  const { data, loading, error } = useFetch('/produk')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')

  const products = (data || []).filter(
    (p) =>
      p.nama_produk.toLowerCase().includes(search.toLowerCase()) &&
      (!type || p.satuan === type)
  )

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <header>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 mb-2">
          <span>Katalog Produk</span>
        </div>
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
      ) : products.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id_produk} produk={p} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Tidak ada produk yang cocok dengan pencarian Anda.
        </div>
      )}
    </div>
  )
}

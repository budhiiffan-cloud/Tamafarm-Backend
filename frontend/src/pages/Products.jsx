import { useState } from 'react'
import ProductCard from '../components/ProductCard'
import { useFetch } from '../lib/useFetch'
import { Recommendations } from './Home'
export default function Products() {
  const { data, loading, error } = useFetch('/produk')
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const products = (data || []).filter(p => p.nama_produk.toLowerCase().includes(search.toLowerCase()) && (!type || p.satuan === type))
  return <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
    <header><h1 className="text-3xl font-extrabold">Produk Tama Farm</h1><p className="mt-3 text-slate-500">Pilih lobster dan paket budidaya sesuai kebutuhan Anda.</p></header>
    <div className="flex flex-wrap gap-3"><input aria-label="Cari produk" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama produk..." className="rounded-xl border border-slate-200 p-3" /><select aria-label="Jenis produk" value={type} onChange={e => setType(e.target.value)} className="rounded-xl border border-slate-200 p-3"><option value="">Semua produk</option><option value="kg">Lobster per kg</option><option value="paket">Paket budidaya</option></select></div>
    {loading ? <p>Memuat produk...</p> : error ? <p role="alert">{error}</p> : products.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{products.map(p => <ProductCard key={p.id_produk} produk={p} />)}</div> : <p>Produk tidak ditemukan.</p>}
    <Recommendations />
  </div>
}

import { Link } from 'react-router-dom'
import { ProductImage } from './ProductCard'

export default function ChatMessageContext({ message }) {
  return (
    <>
      {message.nama_produk && (
        <div className="mb-2 flex items-start gap-3 rounded-lg border border-slate-200 bg-white/80 p-2 text-xs text-slate-700">
          {message.id_produk && (
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded">
              <ProductImage key={message.id_produk} produk={message} className="h-full w-full object-cover" />
            </div>
          )}
          <div className="min-w-0">
            {message.id_produk
              ? <Link className="font-bold underline" to={`/produk/${message.id_produk}`}>{message.nama_produk}</Link>
              : <span className="font-bold">{message.nama_produk}</span>}
            {message.ukuran && <p className="mt-1">Ukuran {message.ukuran}</p>}
            {message.deskripsi && <p className="mt-1 line-clamp-2 break-words">{message.deskripsi}</p>}
          </div>
        </div>
      )}
      {message.kutipan_pesan && (
        <blockquote className="mb-2 rounded border-l-2 border-slate-400 bg-white/70 px-2 py-1 text-xs text-slate-600">
          <span className="block font-semibold">Membalas pesan</span>
          <span className="line-clamp-2 break-words">{message.kutipan_pesan}</span>
        </blockquote>
      )}
    </>
  )
}

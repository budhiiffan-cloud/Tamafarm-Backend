import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { guestOrders, orderHeaders, statusLabel } from '../lib/orders'
import { rupiah, qty } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function BuyerOrderDetail() {
  const { code } = useParams()
  const { user, loading: authLoading } = useAuth()
  const token = guestOrders().find((item) => item.code === code)?.token
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const notifiedRef = useRef(false)

  useEffect(() => {
    const isPaid = order && (order.status_pesanan === 'lunas' || (Number(order.total) - Number(order.total_dibayar || 0)) <= 0)
    if (isPaid && !notifiedRef.current) {
      notifiedRef.current = true
      toast('Pembayaran berhasil diverifikasi & lunas! Pesanan sedang diproses.', 'ok', 4000)
    }
  }, [order?.status_pesanan, order?.total, order?.total_dibayar, toast])

  const load = useCallback(async () => {
    try {
      const response = await api.get(`/pesanan/${code}`, orderHeaders(token))
      setOrder(response.data)
      setError('')
      return response.data
    } catch (err) {
      setError(err.message)
      toast(err.message, 'error', 4000)
    }
  }, [code, token])

  useEffect(() => {
    if (!authLoading) {
      setOrder(null)
      const params = new URLSearchParams(window.location.search)
      const fromMidtrans = params.has('order_id') || params.has('transaction_status') || params.has('status_code')
      if (fromMidtrans) {
        api.post(`/pesanan/${code}/status-pembayaran`, {}, orderHeaders(token))
          .catch(() => {})
          .finally(() => {
            window.history.replaceState({}, '', `/pesanan/${code}`)
            load()
          })
      } else {
        load()
      }
    }
  }, [load, authLoading, user, code, token])

  useEffect(() => {
    if (authLoading) return
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    // Polling hanya saat menunggu pembayaran DP atau pelunasan (setelah penawaran diterima)
    const isWaitingPayment = order && order.status_penawaran === 'diterima' && !['lunas', 'ditolak', 'dibatalkan'].includes(order.status_pesanan)
    const interval = isWaitingPayment ? 4000 : 20000
    const timer = window.setInterval(refreshVisible, interval)
    window.addEventListener('focus', refreshVisible)
    document.addEventListener('visibilitychange', refreshVisible)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshVisible)
      document.removeEventListener('visibilitychange', refreshVisible)
    }
  }, [authLoading, load, order?.status_pesanan])

  async function decision(keputusan) {
    setBusy(true)
    setError('')
    try {
      await api.post(
        `/pesanan/${code}/penawaran`,
        { keputusan, versi_penawaran: order.versi_penawaran },
        orderHeaders(token)
      )
      await load()
    } catch (err) {
      setError(err.message)
      toast(err.message, 'error', 4000)
    } finally {
      setBusy(false)
    }
  }

  async function pay(jenis) {
    setBusy(true)
    setError('')
    try {
      const response = await api.post(
        `/pesanan/${code}/pembayaran`,
        { jenis, return_url: `${window.location.origin}/pesanan/${code}` },
        orderHeaders(token)
      )
      const url = new URL(response.data.redirect_url)
      window.location.assign(url.href)
    } catch (err) {
      const latest = await load()
      const paid = latest && (latest.status_pesanan === 'lunas' || Number(latest.total_dibayar || 0) >= Number(latest.total))
      if (!paid) setError(err.message)
      setBusy(false)
    }
  }

  async function confirmReceived() {
    setBusy(true)
    setError('')
    try {
      await api.post(`/pesanan/${code}/diterima`, {}, orderHeaders(token))
      await load()
      toast('Pesanan telah dikonfirmasi diterima.', 'ok')
    } catch (err) {
      const msg = err.message === 'Too Many Attempts.' ? 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.' : err.message
      setError(msg)
      toast(msg, 'error', 4000)
    } finally {
      setBusy(false)
    }
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm">
        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 max-w-md mx-auto space-y-3">
            <p className="font-bold text-red-700">Tidak dapat menampilkan pesanan</p>
            <p className="text-xs text-red-600">{error}</p>
            <div className="pt-2 flex justify-center gap-2">
              <button onClick={load} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">Coba Lagi</button>
              <Link to="/pesanan" className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold">Ke Pesanan Saya</Link>
            </div>
          </div>
        ) : (
          <p className="text-slate-500 animate-pulse">Memuat data pesanan...</p>
        )}
      </div>
    )
  }

  const dpPaid = order.pembayaran?.some((p) => p.jenis === 'dp' && p.status_bayar === 'dibayar')
  const isWaitingOffer = order.status_penawaran === 'menunggu'
  const isOfferAccepted = order.status_penawaran === 'diterima'
  const remainingPayment = Math.max(0, Number(order.total) - Number(order.total_dibayar || 0))
  const fullyPaid = order.status_pesanan === 'lunas' || remainingPayment === 0
  const shipmentReceived = order.pengiriman?.status_pengiriman === 'diterima'
  const isShipped = order.pengiriman?.status_pengiriman === 'dikirim' || shipmentReceived
  const isCompleted = shipmentReceived && remainingPayment === 0
  const canPayBalance = isOfferAccepted && dpPaid && !fullyPaid && remainingPayment > 0
    && !order.simulasi_pembayaran && !['ditolak', 'dibatalkan'].includes(order.status_pesanan)

  const hasAnyPayment = dpPaid || fullyPaid || (Number(order.total_dibayar || 0) > 0)
  const paymentStepLabel = fullyPaid
    ? 'Pembayaran Lunas'
    : order.boleh_dp
    ? 'Pembayaran DP'
    : 'Pembayaran'
  const steps = [
    { label: 'Pesanan Masuk', done: true },
    { label: 'Penawaran Admin', done: isOfferAccepted || isWaitingOffer },
    { label: paymentStepLabel, done: hasAnyPayment },
    { label: 'Pengiriman', done: isShipped || isCompleted },
    { label: 'Selesai', done: isCompleted },
  ]

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-1">
            <Link to="/pesanan" className="hover:text-slate-700">Pesanan Saya</Link>
            <span>/</span>
            <span className="text-slate-800 font-semibold">{code}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Pesanan #{code}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Dibuat pada: {order.tanggal}
          </p>
        </div>

        <button
          onClick={load}
          disabled={busy}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
        >
          Perbarui Status
        </button>
      </div>



      {/* Visual Stepper */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          {steps.map((st, i) => (
            <div key={st.label} className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-2 ${
                  st.done
                    ? 'bg-[#0c1929] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {st.done ? '✓' : i + 1}
              </div>
              <span className={`text-xs ${st.done ? 'font-bold text-slate-900' : 'text-slate-400'}`}>
                {st.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Offer Decision Card (Product Backlog #6, #7) */}
      {isWaitingOffer && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">
                Penawaran Masuk dari Admin
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                Admin Telah Mengirimkan Rincian Penawaran
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 mt-1">
                Silakan periksa rincian harga satuan dan biaya pengiriman di bawah ini. Anda dapat menyetujui untuk lanjut ke pembayaran.
              </p>
            </div>
            <span className="self-start shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 px-3.5 py-1 text-xs font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
              <span>Menunggu Keputusan</span>
            </span>
          </div>

          {order.catatan_penawaran && (
            <div className="rounded-xl bg-white/80 p-3.5 text-xs text-slate-800 border border-amber-200">
              <strong>Catatan Admin:</strong> {order.catatan_penawaran}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => decision('diterima')}
              disabled={busy}
              className="rounded-xl bg-[#dc4c3e] hover:bg-[#c93f31] px-6 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
            >
              Setujui Penawaran
            </button>
            <button
              onClick={() => decision('ditolak')}
              disabled={busy}
              className="rounded-xl border border-slate-300 hover:bg-slate-100 px-6 py-2.5 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
            >
              Tolak Penawaran
            </button>
          </div>
        </div>
      )}

      {/* Payment Midtrans Card (Product Backlog #8, #22) */}
      {order.simulasi_pembayaran && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">Pembayaran simulasi untuk uji coba. Tidak perlu transfer uang. Unggah contoh bukti melalui aplikasi Tamafarm dan tunggu verifikasi admin.</div>}



      {canPayBalance && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Pelunasan Pesanan</h2>
            <p className="text-xs text-slate-600 mt-1">
              DP sudah dibayar. Sisa tagihan: <strong>{rupiah(remainingPayment)}</strong>.
            </p>
          </div>
          <button
            onClick={() => pay('pelunasan')}
            disabled={busy}
            className="rounded-xl bg-[#dc4c3e] hover:bg-[#c93f31] px-6 py-3 text-xs font-semibold text-white shadow-xs shrink-0 cursor-pointer disabled:opacity-50"
          >
            {busy ? 'Memproses...' : 'Bayar'}
          </button>
        </div>
      )}

      {/* Shipment Tracking Card (Product Backlog #23, #28) */}
      {order.pengiriman && (
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
          <h2 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100">
            Informasi Pengiriman
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-slate-400 block mb-0.5">Ekspedisi / Kurir:</span>
              <span className="font-bold text-slate-800 text-sm">{order.pengiriman.kurir}</span>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Nomor Resi:</span>
              <span className="font-bold text-slate-800 text-sm font-mono">{order.pengiriman.no_resi}</span>
            </div>
            <div>
              <span className="text-slate-400 block mb-0.5">Status Pengiriman:</span>
              <span className="font-bold text-teal-600 text-sm capitalize">{order.pengiriman.status_pengiriman}</span>
            </div>
          </div>

          {order.pengiriman.status_pengiriman === 'dikirim' && (
            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={confirmReceived}
                disabled={busy}
                className="rounded-xl bg-[#0c1929] hover:bg-[#182638] px-5 py-2.5 text-xs font-semibold text-white shadow-xs cursor-pointer"
              >
                Konfirmasi Pesanan Diterima
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-6 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <p>Tanggal dikirim: <strong>{order.pengiriman.tanggal_kirim || '-'}</strong></p>
            <p>Tanggal diterima: <strong>{order.pengiriman.tanggal_terima || 'Belum diterima'}</strong></p>
          </div>
        </div>
      )}

      {/* Order Item Details Card */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
        <h2 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100">
          Rincian Produk & Biaya
        </h2>

        <div className="divide-y divide-slate-100">
          {order.items.map((item) => (
            <div key={item.id_detail} className="py-3 flex items-center justify-between text-xs sm:text-sm">
              <div>
                <p className="font-bold text-slate-900">{item.nama_produk}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {qty(item.jumlah)} {item.satuan} × {rupiah(item.harga_satuan)}
                </p>
              </div>
              <span className="font-bold text-slate-900">{rupiah(item.subtotal)}</span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Biaya Pengiriman</span>
            <span className="font-semibold text-slate-800">{rupiah(order.biaya_pengiriman)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Total yang Sudah Dibayar</span>
            <span className="font-semibold text-emerald-600">{rupiah(order.total_dibayar)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Sisa Tagihan</span>
            <span className="font-semibold text-slate-800">{rupiah(remainingPayment)}</span>
          </div>
          <div className="pt-2 border-t border-slate-100 flex justify-between text-base font-extrabold text-slate-900">
            <span>Total Tagihan</span>
            <span className="text-[#dc4c3e]">{rupiah(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Payment Midtrans Card */}
      {isOfferAccepted && !dpPaid && !fullyPaid && !order.simulasi_pembayaran && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 sm:p-10 shadow-xs space-y-6">
          <div className="text-center max-w-xl mx-auto">
            <span className="text-xs sm:text-sm font-bold text-emerald-800 uppercase tracking-wider block">
              {order.boleh_dp ? 'Pilihan Pembayaran Pesanan' : 'Pembayaran Pesanan'}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1.5">
              Penawaran Disetujui. Silakan {order.boleh_dp ? 'Pilih Metode Pembayaran' : 'Lakukan Pembayaran'}
            </h2>
            <p className="text-sm text-slate-600 mt-1.5">
              {order.boleh_dp
                ? 'Pesanan ini memenuhi kriteria Pre-Order (PO) / pengiriman bulan depan. Anda dapat memilih membayar Down Payment (DP 50%) terlebih dahulu atau langsung membayar Lunas.'
                : 'Pesanan reguler wajib dibayar lunas (100%) untuk segera diproses dan dikirim.'}
            </p>
          </div>
          <div className={`grid grid-cols-1 ${order.boleh_dp ? 'sm:grid-cols-2 max-w-3xl' : 'max-w-lg'} mx-auto gap-5`}>
            {/* Opsi DP - HANYA MUNCUL JIKA order.boleh_dp == true */}
            {order.boleh_dp && (
              <div className="rounded-2xl border border-emerald-300 bg-white p-6 sm:p-7 flex flex-col justify-between text-center shadow-2xs">
                <div>
                  <span className="inline-block px-3 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-800 mb-3">Opsi 1: DP 50%</span>
                  <p className="text-sm text-slate-600">Bayar uang muka terlebih dahulu:</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">{rupiah(Math.round(order.total * 0.5))}</p>
                  <p className="text-xs text-slate-500 mt-1.5">Sisa pelunasan dibayar saat pesanan siap/dikirim.</p>
                </div>
                <button
                  onClick={() => pay('dp')}
                  disabled={busy}
                  className="mt-6 w-full rounded-xl bg-amber-600 hover:bg-amber-700 py-3.5 text-sm font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {busy ? 'Memproses...' : 'Bayar DP (50%)'}
                </button>
              </div>
            )}

            {/* Opsi Lunas */}
            <div className="rounded-2xl border border-emerald-300 bg-white p-6 sm:p-7 flex flex-col justify-between text-center shadow-2xs">
              <div>
                <span className="inline-block px-3 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 mb-3">
                  {order.boleh_dp ? 'Opsi 2: Bayar Lunas' : 'Pembayaran Penuh (100%)'}
                </span>
                <p className="text-sm text-slate-600">Bayar penuh seluruh total tagihan:</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">{rupiah(order.total)}</p>
                <p className="text-xs text-slate-500 mt-1.5">Pesanan langsung diproses tanpa tagihan susulan.</p>
              </div>
              <button
                onClick={() => pay('pelunasan')}
                disabled={busy}
                className="mt-6 w-full rounded-xl bg-[#dc4c3e] hover:bg-[#c93f31] py-3.5 text-sm font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Memproses...' : 'Bayar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

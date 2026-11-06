import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { api } from '../lib/api'
import { rupiah } from '../lib/format'

export default function PaymentSimulator() {
  const { transaction } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [method, setMethod] = useState('qris')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        const res = await api.get(`/simulasi-pembayaran/${encodeURIComponent(transaction)}`)
        setData(res.data)
      } catch (err) {
        setError(err.message || 'Transaksi tidak ditemukan atau telah kedaluwarsa.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [transaction])

  async function handlePay() {
    setSubmitting(true)
    setError('')
    try {
      const res = await api.post(`/simulasi-pembayaran/${encodeURIComponent(transaction)}/sukses`, {
        metode: method
      })
      setSuccess(true)
      setTimeout(() => {
        navigate(`/pesanan/${res.order_code || data.kode_pesanan}`)
      }, 1500)
    } catch (err) {
      setError(err.message || 'Gagal memproses simulasi pembayaran.')
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-slate-600 font-medium">Menghubungkan ke Gateway Pembayaran...</p>
        </div>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl p-6 shadow-sm border border-slate-200 text-center space-y-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h2 className="text-lg font-bold text-slate-900">Pembayaran Tidak Ditemukan</h2>
          <p className="text-xs text-slate-500">{error}</p>
          <Link
            to="/pesanan"
            className="inline-block rounded-xl bg-slate-800 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-700 transition"
          >
            Kembali ke Pesanan Saya
          </Link>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-md border border-emerald-100 text-center space-y-5 animate-in fade-in zoom-in duration-300">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-3xl font-extrabold shadow-xs">
            ✓
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Pembayaran Berhasil!</h2>
            <p className="text-xs text-slate-500 mt-1">
              Transaksi #{transaction} telah diverifikasi otomatis oleh sistem.
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 text-xs text-emerald-900 font-medium">
            Status pesanan #{data?.kode_pesanan} telah diperbarui. Mengalihkan Anda kembali ke detail pesanan...
          </div>
          <div className="w-8 h-8 border-3 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 flex items-center justify-center font-sans">
      <div className="max-w-lg w-full bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
        {/* Top Header Snap Simulation */}
        <div className="bg-[#0c1929] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center font-black text-sm text-emerald-400">
              TF
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight">Tamafarm Pay</h1>
              <p className="text-[11px] text-slate-400">Midtrans Sandbox Simulator</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 border border-emerald-500/30">
            Sandbox Active
          </span>
        </div>

        {/* Amount & Order Info */}
        <div className="bg-slate-50 border-b border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
              Total Pembayaran
            </span>
            <div className="text-2xl font-black text-slate-900 mt-0.5">
              {rupiah(data?.jumlah || 0)}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tagihan: <strong className="capitalize">{data?.jenis === 'dp' ? 'Down Payment (DP 50%)' : 'Pelunasan'}</strong>
            </p>
          </div>
          <div className="text-xs text-slate-500 sm:text-right">
            <p className="font-semibold text-slate-700">Pesanan #{data?.kode_pesanan}</p>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">{data?.id_transaksi}</p>
          </div>
        </div>

        {/* Method Picker */}
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Pilih Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'qris', label: 'QRIS', sub: 'GoPay, OVO, ShopeePay' },
                { id: 'bank_transfer', label: 'BCA Virtual Account', sub: 'Otomatis terverifikasi' },
                { id: 'echannel', label: 'Mandiri Bill', sub: 'Otomatis terverifikasi' },
                { id: 'credit_card', label: 'Kartu Kredit / Debit', sub: 'Simulasi Sandbox' }
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    method === m.id
                      ? 'border-[#0c1929] bg-slate-900 text-white shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <p className="text-xs font-bold">{m.label}</p>
                  <p className={`text-[10px] mt-0.5 ${method === m.id ? 'text-slate-300' : 'text-slate-400'}`}>
                    {m.sub}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Method Preview */}
          {method === 'qris' && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-center space-y-3">
              <p className="text-xs font-semibold text-slate-700">Scan QRIS Demo dengan Kamera / E-Wallet</p>
              {/* QR Mockup */}
              <div className="w-36 h-36 bg-white border border-slate-300 rounded-2xl p-2 mx-auto flex items-center justify-center shadow-2xs">
                <div className="w-full h-full bg-slate-900 rounded-xl p-2 flex flex-col justify-between">
                  <div className="flex justify-between">
                    <div className="w-6 h-6 border-2 border-white rounded-sm"></div>
                    <div className="w-6 h-6 border-2 border-white rounded-sm"></div>
                  </div>
                  <div className="text-[8px] font-mono font-bold text-white tracking-widest text-center">
                    QRIS SANDBOX
                  </div>
                  <div className="flex justify-between">
                    <div className="w-6 h-6 border-2 border-white rounded-sm"></div>
                    <div className="w-3 h-3 bg-emerald-400 rounded-full"></div>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Pada mode simulasi ini, cukup klik tombol konfirmasi di bawah untuk menyelesaikan pembayaran.
              </p>
            </div>
          )}

          {method === 'bank_transfer' && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Nomor Virtual Account BCA</span>
              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-3 font-mono font-bold text-slate-900 text-sm">
                <span>8801 2948 1029 4819</span>
                <span className="text-[10px] font-sans font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                  Aktif
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Atas nama: <strong>TAMAFARM INDONESIA</strong>
              </p>
            </div>
          )}

          {method === 'echannel' && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kode Perusahaan / No. Tagihan</span>
              <div className="bg-white border border-slate-200 rounded-xl p-3 font-mono font-bold text-slate-900 text-xs space-y-1">
                <div>Perusahaan: 70012 (Tamafarm)</div>
                <div>No. Tagihan: 8938 1092 3849</div>
              </div>
            </div>
          )}

          {method === 'credit_card' && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
              <div className="bg-white border border-slate-200 rounded-xl p-3 font-mono space-y-1">
                <div className="text-slate-400 text-[10px]">Kartu Sandbox Visa / Master:</div>
                <div className="font-bold text-slate-900">4811 1111 1111 1111</div>
                <div className="text-[11px] text-slate-500">Exp: 12/28 • CVV: 123</div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-600">
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handlePay}
              className="w-full rounded-2xl bg-[#0c1929] hover:bg-slate-800 text-white py-3.5 px-4 text-xs font-bold shadow-md transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></span>
                  Memverifikasi Pembayaran...
                </>
              ) : (
                <>
                  <span>✓</span> Selesaikan Pembayaran (Simulasi Berhasil)
                </>
              )}
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => navigate(`/pesanan/${data?.kode_pesanan}`)}
              className="w-full rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 py-3 px-4 text-xs font-semibold transition cursor-pointer"
            >
              Batal & Kembali ke Pesanan
            </button>
          </div>
        </div>

        {/* Footer Note */}
        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 text-center text-[11px] text-slate-400">
          Simulasi Gateway Pembayaran • Tidak menggunakan uang nyata
        </div>
      </div>
    </div>
  )
}

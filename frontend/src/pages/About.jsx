import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
export default function About() {
  const { user } = useAuth()
  const consultationLink = user ? '/konsultasi' : '/login?from=/konsultasi'
  return <div className="mx-auto max-w-6xl px-4 py-12">
      <section id="tentang" className="space-y-6 scroll-mt-24 pt-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Tentang Kami</h2>
          <p className="mt-1 text-sm text-slate-500 font-normal">
            Mengenal Tama Farm dan komitmen kami dalam penyediaan lobster air tawar unggulan.
          </p>
        </div>

        {/* 3 Keunggulan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] space-y-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#dc4c3e] flex items-center justify-center font-bold text-lg">
              🦞
            </div>
            <h3 className="text-base font-bold text-slate-900">Budidaya Mandiri Berkualitas</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Lobster air tawar dibudidayakan langsung pada tambak terkontrol dengan monitoring kualitas air (suhu, pH, dan salinitas) yang terjaga untuk memastikan kesegaran optimal.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg">
              ⚖️
            </div>
            <h3 className="text-base font-bold text-slate-900">Transparansi MOQ & Ukuran</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Menyediakan klasifikasi ukuran yang akurat dengan batas minimal pembelian (MOQ) transparan untuk kebutuhan eceran, pasokan restoran reguler, hingga kuantiti ekspor.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-lg">
              🤝
            </div>
            <h3 className="text-base font-bold text-slate-900">Program Kemitraan Terbina</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Mendukung petani baru lewat Paket Pemula dan Paket Farmer, dilengkapi bibit sehat, pakan starter bernutrisi tinggi, dan bimbingan teknis budidaya hingga masa panen.
            </p>
          </div>
        </div>

        {/* Profil Lokasi & Hubungi Kami Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-[#dc4c3e] uppercase tracking-wider block">
              📍 LOKASI TAMBAK & DISTRIBUSI
            </span>
            <h4 className="text-lg font-bold text-slate-900">
              Pusat Budidaya & Distribusi Tama Farm
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              <strong>Alamat:</strong> Jl. Tik Nibung 2 No.16, RT.002/RW.08, Perak Utara, Kec. Pabean Cantian, Kota Surabaya, Jawa Timur 60165<br />
              <strong>Penanggung Jawab:</strong> Ahmad Rama Aditiya Iswanto · <strong>WhatsApp:</strong> 0857-5597-1102
            </p>
            <div className="pt-2 flex flex-wrap gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2.5 py-1 border border-slate-200">
                🕒 Buka: Setiap Hari (08.00 - 18.00 WIB)
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2.5 py-1 border border-slate-200">
                🚚 Melayani Ambil di Tempat & Kirim Luar Kota
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <Link
              to={consultationLink}
              state={!user ? { from: '/konsultasi' } : undefined}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c1929] hover:bg-[#182638] text-white active:scale-95 px-6 py-3 text-xs font-bold transition-all duration-200 shadow-md cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Chat Konsultasi</span>
            </Link>
          </div>
        </div>
      </section>
</div>
}

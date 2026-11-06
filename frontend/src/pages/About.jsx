import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function AboutSection() {
  const { user } = useAuth()
  const consultationLink = user ? '/konsultasi' : '/login?from=/konsultasi'

  return (
    <section id="tentang" className="space-y-8 scroll-mt-24 pt-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#dc4c3e]">
            Profil Usaha & Budidaya
          </span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Tentang Tama Farm
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">
            Pusat budidaya, pembesaran, dan pembenihan lobster air tawar (<em>Cherax quadricarinatus</em>) terstandarisasi di Surabaya. Menjamin pasokan segar untuk kebutuhan kuliner dan indukan bibit unggul.
          </p>
        </div>
      </div>

      {/* 3 Keunggulan Utama dengan SVG Icon Profesional */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1 */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-[#dc4c3e]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Tambak Terawat & Air Higienis</h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              Sirkulasi air dengan filtrasi biologis dan pengawasan pH harian menjamin lobster aktif, berbobot padat, dan daging bersih tanpa bau lumpur.
            </p>
          </div>
        </div>

        {/* Card 2 */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
              <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
              <path d="M7 21h10" />
              <path d="M12 3v18" />
              <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Klasifikasi Ukuran Akurat</h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              Grading ukuran konsumsi (10–12 ekor/kg, 7–8 ekor/kg) dan indukan siap pijah dengan timbangan jujur dan minimal pembelian fleksibel.
            </p>
          </div>
        </div>

        {/* Card 3 */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs hover:border-slate-300 hover:shadow-md transition-all space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="16" height="13" x="4" y="5" rx="2" />
              <path d="m4 9 8 5 8-5" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Garansi Pengiriman Hidup</h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              Sistem packing beroksigen untuk kiriman ekspedisi luar kota serta layanan pengantaran instan area Surabaya dan sekitarnya.
            </p>
          </div>
        </div>
      </div>

      {/* Profil Lokasi & Hubungi Kami Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#dc4c3e]">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>Pusat Tambak & Distribusi</span>
            </div>

            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Pusat Budidaya Tama Farm Surabaya
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                <strong>Alamat:</strong> Jl. Tik Nibung 2 No.16, RT.002/RW.08, Perak Utara, Kec. Pabean Cantian, Kota Surabaya, Jawa Timur 60165
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 pt-2">
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200/60 p-3 font-medium">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500 shrink-0">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>Buka Setiap Hari: 08.00 - 18.00 WIB</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200/60 p-3 font-medium">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-500 shrink-0">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span>Penanggung Jawab: Ahmad Rama Aditiya I.</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-start lg:items-end justify-center gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-8">
            <span className="text-xs text-slate-500">Punya kebutuhan khusus atau pesanan resto?</span>
            <Link
              to={consultationLink}
              state={!user ? { from: '/konsultasi' } : undefined}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c1929] hover:bg-[#182638] text-white active:scale-95 px-6 py-3 text-sm font-semibold transition-all duration-200 shadow-sm cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Konsultasi & Chat</span>
            </Link>
            <a
              href="https://wa.me/6285755971102"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 hover:border-slate-400 bg-white text-slate-700 hover:text-slate-900 active:scale-95 px-6 py-2.5 text-xs font-semibold transition-all cursor-pointer"
            >
              <span>WhatsApp: 0857-5597-1102</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function About() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
      <AboutSection />
    </div>
  )
}

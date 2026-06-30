import Link from 'next/link'
import { Compass, ShieldCheck, CreditCard, Users, LogIn } from 'lucide-react'

export const metadata = {
  title: 'ADVENTURE | Open Trip Management System',
  description: 'Sistem Manajemen dan Pemesanan Open Trip Terpadu.',
}

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col relative overflow-hidden font-sans">
      {/* Background Gradients */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full bg-emerald-500/10 blur-3xl -z-10 animate-pulse" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] rounded-full bg-emerald-600/5 blur-3xl -z-10 animate-pulse" />

      {/* Header / Navbar */}
      <header className="h-20 w-full max-w-7xl mx-auto px-6 flex items-center justify-between border-b border-zinc-900">
        <span className="text-2xl font-bold tracking-widest text-emerald-500">
          ADVENTURE
        </span>
        <div className="flex items-center gap-4">
          <Link
            href="/auth/signin"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 hover:text-emerald-500 text-sm font-semibold transition-all"
          >
            <LogIn className="h-4 w-4" />
            Masuk Staff
          </Link>
          <Link
            href="/auth/signup"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-all shadow-lg shadow-emerald-500/20"
          >
            Daftar Customer
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto px-6 flex flex-col justify-center items-center text-center py-20">
        <div className="space-y-6 max-w-3xl">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 tracking-wider uppercase">
            Platform Manajemen Open Trip Terintegrasi
          </span>
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Kelola Bisnis Open Trip Anda dalam{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-500">
              Satu Sistem Terpadu
            </span>
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Mulai dari perencanaan perjalanan, penugasan Tour Leader, sistem pemesanan dinamis, pembayaran otomatis, hingga pembukuan laba rugi.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
            <Link
              href="/auth/signup"
              className="px-8 py-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base transition-all shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              Registrasi Sekarang
            </Link>
            <Link
              href="/auth/signin"
              className="px-8 py-4 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 text-zinc-300 font-bold text-base transition-all flex items-center justify-center gap-2"
            >
              Kembali ke Dashboard
            </Link>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 w-full mt-24">
          <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-left hover:border-emerald-500/30 transition-all">
            <div className="p-3 w-fit rounded-xl bg-emerald-500/10 text-emerald-400 mb-4">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg mb-2 text-white">Trip & Itinerary</h3>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Atur destinasi, buat paket harga fleksibel, dan rancang rute jadwal harian detail dengan slug SEO-friendly.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-left hover:border-emerald-500/30 transition-all">
            <div className="p-3 w-fit rounded-xl bg-emerald-500/10 text-emerald-400 mb-4">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg mb-2 text-white">Sesi Aman & Terlacak</h3>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Autentikasi tingkat tinggi dengan Argon2id password hashing, rotasi JWT token, dan logging audit aktivitas.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-left hover:border-emerald-500/30 transition-all">
            <div className="p-3 w-fit rounded-xl bg-emerald-500/10 text-emerald-400 mb-4">
              <CreditCard className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg mb-2 text-white">Booking & Kuota</h3>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Pemesanan dinamis berbasis total pax dengan transaction locks untuk menghindari duplikasi pemesanan.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-left hover:border-emerald-500/30 transition-all">
            <div className="p-3 w-fit rounded-xl bg-emerald-500/10 text-emerald-400 mb-4">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg mb-2 text-white">Manajemen Staff</h3>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Pembagian peran operasional secara detail (Admins, Tour Leaders) untuk efisiensi eksekusi tur.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-16 w-full max-w-7xl mx-auto px-6 flex items-center justify-between border-t border-zinc-900 text-zinc-600 text-xs mt-12">
        <p>&copy; 2026 Open Trip Management System. All rights reserved.</p>
        <p>Built with Next.js 16 & Prisma ORM</p>
      </footer>
    </div>
  )
}

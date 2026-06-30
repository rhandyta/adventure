import { cookies } from 'next/headers'
import Link from 'next/link'
import { verifyAccessToken } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import {
  Compass,
  Users,
  Calendar,
  Layers,
  Activity,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'

export const metadata = {
  title: 'Dashboard | ADVENTURE',
}

export default async function DashboardPage() {
  // 1. Authenticate user
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value
  const user = token ? await verifyAccessToken(token) : null

  // 2. Fetch statistics
  const totalTrips = await prisma.trip.count({
    where: { deletedAt: null },
  })

  const openBookingTrips = await prisma.trip.count({
    where: { status: 'OPEN_BOOKING', deletedAt: null },
  })

  const totalStaff = await prisma.user.count({
    where: {
      deletedAt: null,
      userRoles: {
        some: {
          role: {
            name: { in: ['SUPER_ADMIN', 'ADMIN_OPERASIONAL', 'TOUR_LEADER'] },
          },
        },
      },
    },
  })

  // Fetch recent audit logs
  const recentLogs = await prisma.auditLog.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: {
      user: true,
    },
  })


  const activeBookedPax = await prisma.booking.aggregate({
    _sum: {
      totalPax: true,
    },
    where: {
      bookingStatus: 'ACTIVE',
      paymentStatus: { in: ['PAID', 'PENDING_PAYMENT', 'WAITING_VERIFICATION'] },
      expiredAt: { gt: new Date() },
      deletedAt: null,
    },
  })

  const totalSoldPax = activeBookedPax._sum.totalPax || 0

  return (
    <div className="space-y-10">
      {/* Welcome Banner */}
      <div className="p-8 rounded-3xl border border-emerald-500/10 bg-emerald-500/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[300px] h-[300px] rounded-full bg-emerald-500/10 blur-3xl -z-10 animate-pulse" />
        
        <div className="space-y-3 max-w-2xl">
          <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
            Staff Back-Office Portal
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
            Selamat Datang Kembali, <span className="text-emerald-400">{user?.name || 'Staf'}</span>!
          </h1>
          <p className="text-sm text-zinc-400">
            Berikut adalah ringkasan operasional open trip terpadu Anda hari ini. Gunakan panel navigasi di sebelah kiri untuk mengelola konten keberangkatan atau staf.
          </p>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/30 backdrop-blur flex items-center justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
              Total Perjalanan
            </span>
            <span className="text-3xl font-extrabold text-white font-mono">{totalTrips}</span>
            <span className="text-[10px] text-zinc-600 block">perjalanan aktif terdaftar</span>
          </div>
          <div className="p-3.5 rounded-xl bg-zinc-800/60 text-emerald-500">
            <Compass className="h-6 w-6" />
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/30 backdrop-blur flex items-center justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
              Buka Pemesanan (Open)
            </span>
            <span className="text-3xl font-extrabold text-white font-mono">{openBookingTrips}</span>
            <span className="text-[10px] text-emerald-500/70 block">tersedia untuk dipesan</span>
          </div>
          <div className="p-3.5 rounded-xl bg-zinc-800/60 text-emerald-500">
            <Calendar className="h-6 w-6" />
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/30 backdrop-blur flex items-center justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
              Kuota Tiket Terjual
            </span>
            <span className="text-3xl font-extrabold text-white font-mono">{totalSoldPax}</span>
            <span className="text-[10px] text-zinc-600 block">pax tiket aktif dikonfirmasi</span>
          </div>
          <div className="p-3.5 rounded-xl bg-zinc-800/60 text-emerald-500">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/30 backdrop-blur flex items-center justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
              Staff Terdaftar
            </span>
            <span className="text-3xl font-extrabold text-white font-mono">{totalStaff}</span>
            <span className="text-[10px] text-zinc-600 block">pengguna operasional</span>
          </div>
          <div className="p-3.5 rounded-xl bg-zinc-800/60 text-emerald-500">
            <Users className="h-6 w-6" />
          </div>
        </div>

      </div>

      {/* Grid Layout: Quick Navigation & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column - Navigation Link Cards */}
        <div className="lg:col-span-1 space-y-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Layers className="h-5 w-5 text-emerald-500" /> Aksi Cepat
          </h2>

          <div className="space-y-4">
            <Link
              href="/dashboard/trips/new"
              className="p-5 rounded-2xl border border-zinc-850 hover:border-emerald-500/30 bg-zinc-900/20 hover:bg-zinc-900/40 transition-all flex items-center justify-between group"
            >
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-white group-hover:text-emerald-400 transition-colors">
                  Buat Trip Baru
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Rancang draf perjalanan, pasang paket harga, dan itinerary harian.
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-zinc-600 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/dashboard/trips"
              className="p-5 rounded-2xl border border-zinc-850 hover:border-emerald-500/30 bg-zinc-900/20 hover:bg-zinc-900/40 transition-all flex items-center justify-between group"
            >
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-white group-hover:text-emerald-400 transition-colors">
                  Kelola Daftar Trip
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Pantau ketersediaan kursi, ubah itineraries, dan publish/batal trip.
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-zinc-600 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/trips"
              target="_blank"
              className="p-5 rounded-2xl border border-zinc-850 hover:border-emerald-500/30 bg-zinc-900/20 hover:bg-zinc-900/40 transition-all flex items-center justify-between group"
            >
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-white group-hover:text-emerald-400 transition-colors">
                  Pratinjau Katalog Publik
                </h3>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Buka katalog pencarian dan etalase detail perjalanan milik pelanggan.
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-zinc-600 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Right Column - Audit Activity Logs */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-500" /> Log Aktivitas Sistem Terkini
          </h2>

          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/30 backdrop-blur space-y-4">
            {recentLogs.length === 0 ? (
              <div className="py-12 text-center text-zinc-600 text-xs">
                Belum ada aktivitas audit log yang tercatat.
              </div>
            ) : (
              <div className="divide-y divide-zinc-850">
                {recentLogs.map((log) => (
                  <div key={log.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-zinc-800/80 text-zinc-400 mt-0.5">
                      {log.action.includes('LOGIN') ? (
                        <UserCheck className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline gap-2">
                        <span className="text-sm font-bold text-white truncate">
                          {log.action}
                        </span>
                        <span className="text-[10px] text-zinc-500 shrink-0 font-mono">
                          {new Date(log.createdAt).toLocaleString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        Aksi dieksekusi oleh <span className="font-semibold text-zinc-300">{log.user?.name || 'Sistem'}</span> ({log.user?.email || 'System Account'}).
                      </p>
                      <p className="text-[10px] text-zinc-600 mt-1 flex flex-wrap gap-x-4">
                        <span>IP: {log.ipAddress || 'Unknown'}</span>
                        <span className="truncate max-w-[300px]">Browser: {log.userAgent || 'Unknown'}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}

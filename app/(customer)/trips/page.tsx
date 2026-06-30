import Link from 'next/link'
import { Calendar, MapPin, Users, Compass, Search, ArrowRight } from 'lucide-react'
import { getTripsList } from '@/features/trips/services'
import prisma from '@/lib/prisma'

export const metadata = {
  title: 'Katalog Open Trip Terbaru | ADVENTURE',
  description: 'Jelajahi petualangan seru dan temukan paket Open Trip terbaik Anda di seluruh Indonesia.',
}

interface CatalogPageProps {
  searchParams: Promise<{ q?: string }>
}

export default async function PublicTripsCatalogPage({ searchParams }: CatalogPageProps) {
  const { q } = await searchParams
  
  // Get all trips list with active booking or full booked statuses
  const rawTrips = await getTripsList({
    destination: q,
  })

  // Filter out drafts and cancellations for public catalog
  const trips = rawTrips.filter((t) => t.status === 'OPEN_BOOKING' || t.status === 'FULL_BOOKED')

  // Fetch primary cover images for each trip
  const tripsWithCovers = await Promise.all(
    trips.map(async (trip) => {
      const primaryMedia = await prisma.media.findFirst({
        where: {
          entityType: 'TRIP',
          entityId: trip.id,
          isPrimary: true,
        },
      })
      
      const fallbackMedia = await prisma.media.findFirst({
        where: {
          entityType: 'TRIP',
          entityId: trip.id,
        },
        orderBy: {
          sortOrder: 'asc',
        },
      })

      return {
        ...trip,
        coverUrl: primaryMedia?.url || fallbackMedia?.url || '/images/trip-placeholder.jpg',
      }
    })
  )

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price)
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[400px] rounded-full bg-emerald-500/5 blur-3xl -z-10 animate-pulse" />
      <div className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] rounded-full bg-teal-500/5 blur-3xl -z-10 animate-pulse" />

      {/* Hero Section Banner */}
      <div className="border-b border-zinc-900 bg-zinc-900/10 py-16 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-4">
          <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">
            Katalog Destinasi
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Temukan{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">
              Petualangan Impian
            </span>{' '}
            Anda
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl mx-auto">
            Jelajahi keindahan nusantara dengan paket open trip hemat, terstruktur, aman, dan berkesan.
          </p>

          {/* Search Bar Form */}
          <form action="/trips" method="GET" className="max-w-md mx-auto pt-6 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                name="q"
                defaultValue={q || ''}
                placeholder="Cari destinasi (e.g. Bromo, Bajo)..."
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-800 bg-zinc-900/60 text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none transition-all text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-all"
            >
              Cari
            </button>
          </form>
        </div>
      </div>

      {/* Main Catalog Grid */}
      <main className="max-w-7xl mx-auto px-6 py-16">
        {tripsWithCovers.length === 0 ? (
          <div className="p-16 text-center border border-zinc-900 rounded-3xl bg-zinc-900/10 flex flex-col items-center gap-3">
            <Compass className="h-12 w-12 text-zinc-700 animate-pulse" />
            <h3 className="text-lg font-bold text-white">Tidak Ada Trip Ditemukan</h3>
            <p className="text-sm text-zinc-500">
              Coba gunakan kata kunci pencarian destinasi lain atau bersihkan filter pencarian.
            </p>
            {q && (
              <Link href="/trips" className="text-emerald-400 text-xs font-bold hover:underline mt-2">
                Kembali ke Semua Trip
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {tripsWithCovers.map((trip) => {
              const cheapestPackage = trip.tripPackages.reduce(
                (min, pkg) => (Number(pkg.price) < min ? Number(pkg.price) : min),
                Infinity
              )

              return (
                <div
                  key={trip.id}
                  className="rounded-2xl border border-zinc-900 bg-zinc-900/20 hover:border-emerald-500/20 transition-all flex flex-col overflow-hidden group shadow-lg"
                >
                  {/* Aspect Video Cover */}
                  <div className="aspect-video relative overflow-hidden bg-zinc-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={trip.coverUrl}
                      alt={trip.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    
                    {trip.status === 'FULL_BOOKED' && (
                      <span className="absolute top-3 left-3 px-2 py-1 rounded text-[9px] font-extrabold bg-amber-500 text-black uppercase tracking-wider">
                        Penuh
                      </span>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5 text-zinc-500 text-xs">
                        <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                        <span>{trip.destination}</span>
                      </div>
                      <h3 className="font-bold text-lg text-white hover:text-emerald-400 transition-colors">
                        <Link href={`/trips/${trip.slug}`}>{trip.title}</Link>
                      </h3>
                      <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                        {trip.description}
                      </p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-zinc-900">
                      {/* Meta stats */}
                      <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-zinc-600" />
                          <span>
                            {new Date(trip.startDate).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 justify-end">
                          <Users className="h-3.5 w-3.5 text-zinc-600" />
                          <span>
                            {trip.availableQuota} / {trip.quota} Pax
                          </span>
                        </div>
                      </div>

                      {/* Pricing + Link */}
                      <div className="flex justify-between items-center pt-2">
                        <div>
                          <div className="text-[10px] text-zinc-500 uppercase font-semibold">
                            Mulai Dari
                          </div>
                          <div className="text-lg font-extrabold text-emerald-400 font-mono">
                            {cheapestPackage === Infinity ? 'Hubungi Admin' : formatPrice(cheapestPackage)}
                          </div>
                        </div>
                        <Link
                          href={`/trips/${trip.slug}`}
                          className="flex items-center gap-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/30 text-xs font-bold text-zinc-200 group-hover:text-white transition-all"
                        >
                          Detail <ArrowRight className="h-3.5 w-3.5 text-emerald-500 ml-1 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

import Link from 'next/link'
import { Plus, Edit2, Calendar, MapPin, Users, Compass, Eye } from 'lucide-react'
import { getTripsList } from '@/features/trips/services'
import DeleteTripButton from './delete-button'

export const metadata = {
  title: 'Manajemen Open Trip | ADVENTURE',
}

export default async function TripsDashboardPage() {
  const trips = await getTripsList()

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-zinc-800 text-zinc-400 border-zinc-700'
      case 'OPEN_BOOKING':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      case 'FULL_BOOKED':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      case 'ONGOING':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      case 'COMPLETED':
        return 'bg-teal-500/10 text-teal-400 border-teal-500/20'
      case 'CANCELLED':
        return 'bg-red-500/10 text-red-400 border-red-500/20'
      default:
        return 'bg-zinc-800 text-zinc-400 border-zinc-700'
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price)
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Manajemen Trip</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Buat draf trip, rancang itinerary harian, atur paket harga, dan pantau ketersediaan kuota.
          </p>
        </div>
        <Link
          href="/dashboard/trips/new"
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-all shadow-lg shadow-emerald-500/15 w-fit"
        >
          <Plus className="h-4 w-4" /> Tambah Trip Baru
        </Link>
      </div>

      {/* Table Container */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 backdrop-blur overflow-hidden">
        {trips.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <Compass className="h-12 w-12 text-zinc-700 animate-pulse" />
            <h3 className="font-bold text-lg text-white">Belum Ada Trip Terdaftar</h3>
            <p className="text-sm text-zinc-500 max-w-sm">
              Mulai dengan menambahkan trip perdana Anda untuk dipublikasikan ke katalog publik.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-zinc-300">
              <thead className="bg-zinc-950/60 text-xs font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-850">
                <tr>
                  <th className="px-6 py-4">Perjalanan</th>
                  <th className="px-6 py-4">Tujuan & Titik Kumpul</th>
                  <th className="px-6 py-4">Tanggal Keberangkatan</th>
                  <th className="px-6 py-4">Kuota Tersedia</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {trips.map((trip) => {
                  const cheapestPackage = trip.tripPackages.reduce(
                    (min, pkg) => (Number(pkg.price) < min ? Number(pkg.price) : min),
                    Infinity
                  )

                  return (
                    <tr key={trip.id} className="hover:bg-zinc-900/40 transition-colors">
                      {/* Trip info */}
                      <td className="px-6 py-5">
                        <div className="font-bold text-white text-base hover:text-emerald-400 transition-colors">
                          <Link href={`/trips/${trip.slug}`} target="_blank">
                            {trip.title}
                          </Link>
                        </div>
                        <div className="text-xs text-zinc-500 mt-1">
                          Mulai dari{' '}
                          <span className="font-mono text-emerald-400 font-bold">
                            {cheapestPackage === Infinity ? 'Belum diset' : formatPrice(cheapestPackage)}
                          </span>
                        </div>
                      </td>

                      {/* Destination & Meeting point */}
                      <td className="px-6 py-5 space-y-1">
                        <div className="flex items-center gap-1.5 text-zinc-300">
                          <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                          <span>{trip.destination}</span>
                        </div>
                        <div className="text-xs text-zinc-500">M.P: {trip.meetingPoint}</div>
                      </td>

                      {/* Dates */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-zinc-500" />
                          <div className="text-xs">
                            <div className="font-semibold text-zinc-300">
                              {new Date(trip.startDate).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                            <div className="text-[10px] text-zinc-500">
                              s.d{' '}
                              {new Date(trip.endDate).toLocaleDateString('id-ID', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Quota */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-zinc-500" />
                          <div>
                            <div className="font-bold text-white font-mono">
                              {trip.availableQuota} <span className="text-zinc-500 font-normal">/ {trip.quota}</span>
                            </div>
                            <div className="text-[10px] text-zinc-500">pax tersisa</div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusBadgeClass(
                            trip.status
                          )}`}
                        >
                          {trip.status === 'OPEN_BOOKING'
                            ? 'BUKA PEMESANAN'
                            : trip.status === 'FULL_BOOKED'
                            ? 'PENUH'
                            : trip.status === 'DRAFT'
                            ? 'DRAF'
                            : trip.status === 'ONGOING'
                            ? 'BERJALAN'
                            : trip.status === 'COMPLETED'
                            ? 'SELESAI'
                            : 'BATAL'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-5 text-right space-x-2">
                        <Link
                          href={`/trips/${trip.slug}`}
                          target="_blank"
                          className="inline-flex p-2 rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white transition-all"
                          title="Lihat Pratinjau Publik"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/dashboard/trips/${trip.id}/edit`}
                          className="inline-flex p-2 rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-emerald-400 transition-all"
                          title="Ubah Rencana Perjalanan"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </Link>
                        <DeleteTripButton tripId={trip.id} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

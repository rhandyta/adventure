import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  Calendar,
  MapPin,
  Check,
  X,
  ChevronRight,
  HelpCircle,
  Clock,
} from 'lucide-react'
import { getTripBySlug } from '@/features/trips/services'

interface TripDetailPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: TripDetailPageProps) {
  const { slug } = await params
  const trip = await getTripBySlug(slug)
  if (!trip) return {}

  return {
    title: `${trip.title} | ADVENTURE`,
    description: trip.description.substring(0, 160),
  }
}

export default async function PublicTripDetailPage({ params }: TripDetailPageProps) {
  const { slug } = await params
  const trip = await getTripBySlug(slug)

  if (!trip) {
    notFound()
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price)
  }

  const formatDuration = (start: Date, end: Date) => {
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
    const nights = diffDays - 1
    return `${diffDays} Hari ${nights} Malam`
  }

  const inclusions = trip.tripInfoItems.filter((item) => item.type === 'INCLUSION')
  const exclusions = trip.tripInfoItems.filter((item) => item.type === 'EXCLUSION')
  const requirements = trip.tripInfoItems.filter((item) => item.type === 'REQUIREMENT')

  const primaryImage = trip.gallery.find((g) => g.isPrimary)?.url || trip.gallery[0]?.url || '/images/trip-placeholder.jpg'

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans pb-24">
      {/* Hero Banner with Cover Photo */}
      <div className="relative h-[50vh] md:h-[60vh] w-full bg-zinc-950 overflow-hidden border-b border-zinc-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={primaryImage}
          alt={trip.title}
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
        
        {/* Banner Details */}
        <div className="absolute bottom-0 inset-x-0 max-w-7xl mx-auto px-6 pb-10 space-y-4">
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 uppercase">
              {trip.destination}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-zinc-800 text-zinc-300">
              {formatDuration(trip.startDate, trip.endDate)}
            </span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight max-w-4xl">
            {trip.title}
          </h1>
          
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-zinc-400 text-xs md:text-sm">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-500" /> Meeting Point: {trip.meetingPoint}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-emerald-500" />{' '}
              {new Date(trip.startDate).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}{' '}
              -{' '}
              {new Date(trip.endDate).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Grid Content Layout */}
      <main className="max-w-7xl mx-auto px-6 mt-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* Left Side Content - Details, Itinerary, FAQs */}
        <div className="lg:col-span-2 space-y-12">
          
          {/* Description */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white uppercase tracking-wider border-l-4 border-emerald-500 pl-3">
              Tentang Perjalanan
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed whitespace-pre-line">
              {trip.description}
            </p>
          </div>

          {/* Photo Gallery (Grid) */}
          {trip.gallery.length > 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white uppercase tracking-wider border-l-4 border-emerald-500 pl-3">
                Galeri Foto
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {trip.gallery.map((img) => (
                  <div key={img.id} className="aspect-video rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt={img.altText || trip.title} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Itineraries */}
          {trip.itineraries.length > 0 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-white uppercase tracking-wider border-l-4 border-emerald-500 pl-3">
                Rencana Perjalanan (Itinerary)
              </h2>
              
              <div className="space-y-6 relative border-l-2 border-zinc-800 ml-4 pl-6">
                {trip.itineraries.map((it) => (
                  <div key={it.id} className="relative group">
                    {/* Dot pin */}
                    <div className="absolute -left-[31px] top-1.5 h-4 w-4 rounded-full border border-emerald-500 bg-zinc-950 group-hover:bg-emerald-500 transition-colors" />
                    
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-xs font-black text-emerald-400 tracking-wider">
                          HARI {it.dayNumber}
                        </span>
                        <h3 className="font-bold text-base text-white">{it.title}</h3>
                        {(it.startTime || it.endTime) && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 font-semibold bg-zinc-900 px-2 py-0.5 rounded border border-zinc-850">
                            <Clock className="h-3 w-3" /> {it.startTime || '--:--'} - {it.endTime || '--:--'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed whitespace-pre-line">
                        {it.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Inclusions & Exclusions */}
          {(inclusions.length > 0 || exclusions.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Inclusions */}
              {inclusions.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-widest border-b border-emerald-500/10 pb-2">
                    Fasilitas Termasuk (Inclusions)
                  </h3>
                  <ul className="space-y-2.5 text-xs text-zinc-400">
                    {inclusions.map((item) => (
                      <li key={item.id} className="flex gap-2.5 items-start">
                        <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item.content}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Exclusions */}
              {exclusions.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-red-400 uppercase tracking-widest border-b border-red-500/10 pb-2">
                    Tidak Termasuk (Exclusions)
                  </h3>
                  <ul className="space-y-2.5 text-xs text-zinc-400">
                    {exclusions.map((item) => (
                      <li key={item.id} className="flex gap-2.5 items-start">
                        <X className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                        <span>{item.content}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Requirements */}
          {requirements.length > 0 && (
            <div className="p-5 rounded-2xl border border-zinc-900 bg-zinc-900/10 space-y-3">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                Persyaratan & Perlengkapan (Requirements)
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-zinc-400">
                {requirements.map((item) => (
                  <li key={item.id}>{item.content}</li>
                ))}
              </ul>
            </div>
          )}

          {/* FAQs */}
          {trip.tripFaqs.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white uppercase tracking-wider border-l-4 border-emerald-500 pl-3">
                Pertanyaan Umum (FAQs)
              </h2>
              <div className="space-y-3">
                {trip.tripFaqs.map((faq) => (
                  <div key={faq.id} className="p-5 rounded-xl border border-zinc-900 bg-zinc-900/10 space-y-2">
                    <h4 className="font-bold text-sm text-zinc-200 flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-emerald-400 shrink-0" /> {faq.question}
                    </h4>
                    <p className="text-xs text-zinc-400 pl-6 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Right Side Sidebar - Selection & Check-out Card */}
        <div className="lg:col-span-1">
          <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/30 backdrop-blur sticky top-24 space-y-6 shadow-xl">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block">
                Sisa Kuota Tersedia
              </span>
              <div className="flex items-baseline gap-1 text-2xl font-bold text-white font-mono">
                {trip.availableQuota}{' '}
                <span className="text-xs text-zinc-500 font-sans font-normal">
                  / {trip.quota} Pax
                </span>
              </div>
            </div>

            {/* Pricing Packages */}
            <div className="space-y-4 pt-4 border-t border-zinc-800">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Pilih Paket Harga
              </h3>
              <div className="space-y-3">
                {trip.tripPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="p-4 rounded-xl border border-zinc-800/80 bg-zinc-950/60 flex flex-col gap-1.5 hover:border-emerald-500/30 transition-all cursor-pointer"
                  >
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs font-bold text-zinc-200">{pkg.name}</span>
                      <span className="text-sm font-black text-emerald-400 font-mono">
                        {formatPrice(Number(pkg.price))}
                      </span>
                    </div>
                    {pkg.description && (
                      <p className="text-[10px] text-zinc-500 leading-relaxed">
                        {pkg.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Check status & Book CTA */}
            <div className="pt-6 border-t border-zinc-800">
              {trip.status !== 'OPEN_BOOKING' ? (
                <div className="p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-400 text-xs font-semibold text-center leading-relaxed">
                  {trip.status === 'FULL_BOOKED'
                    ? 'Tur ini sudah terisi penuh (Full Booked)'
                    : trip.status === 'CANCELLED'
                    ? 'Perjalanan ini dibatalkan oleh pihak operator'
                    : 'Pemesanan untuk tur ini belum dibuka atau sudah selesai'}
                </div>
              ) : (
                <Link
                  href={`/checkout?trip=${trip.id}`}
                  className="w-full py-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm transition-all shadow-xl shadow-emerald-500/15 flex items-center justify-center gap-1.5"
                >
                  Pesan Sekarang <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            <div className="text-[10px] text-zinc-600 text-center leading-relaxed">
              *Tenggat waktu konfirmasi pembayaran adalah 30 menit setelah invoice pesanan terbit.
            </div>
          </div>
        </div>

      </main>
    </div>
  )
}

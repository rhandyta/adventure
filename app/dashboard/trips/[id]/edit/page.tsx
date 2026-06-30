/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound } from 'next/navigation'
import TripForm from '@/features/trips/components/trip-form'
import { updateTripAction } from '@/features/trips/actions'
import { getTripById } from '@/features/trips/services'

interface EditTripPageProps {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: 'Edit Trip | ADVENTURE',
}

export default async function EditTripPage({ params }: EditTripPageProps) {
  const { id } = await params
  const trip = await getTripById(id)

  if (!trip) {
    notFound()
  }

  // Format initialData to match TripForm's expected type
  const formattedTripData = {
    ...trip,
    startDate: trip.startDate.toISOString(),
    endDate: trip.endDate.toISOString(),
    tripPackages: trip.tripPackages.map((pkg) => ({
      id: pkg.id,
      name: pkg.name,
      price: Number(pkg.price),
      description: pkg.description,
    })),
    itineraries: trip.itineraries.map((it) => ({
      id: it.id,
      dayNumber: it.dayNumber,
      title: it.title,
      description: it.description,
      startTime: it.startTime,
      endTime: it.endTime,
      sortOrder: it.sortOrder,
    })),
    tripInfoItems: trip.tripInfoItems.map((item) => ({
      id: item.id,
      type: item.type,
      content: item.content,
    })),
    tripFaqs: trip.tripFaqs.map((faq) => ({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      sortOrder: faq.sortOrder,
    })),
    gallery: trip.gallery.map((g) => ({
      id: g.id,
      url: g.url,
      isPrimary: g.isPrimary,
      sortOrder: g.sortOrder,
      altText: g.altText,
    })),
  }

  // Bind trip.id to the update action
  const boundUpdateAction = updateTripAction.bind(null, id)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Ubah Rencana Perjalanan</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Sesuaikan detail keberangkatan, harga paket, jadwal aktivitas harian, atau galeri gambar trip yang aktif.
        </p>
      </div>

      <TripForm
        initialData={formattedTripData as any}
        onSubmitAction={boundUpdateAction}
        submitLabel="Simpan Perubahan"
      />
    </div>
  )
}

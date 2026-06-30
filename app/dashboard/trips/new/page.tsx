import TripForm from '@/features/trips/components/trip-form'
import { createTripAction } from '@/features/trips/actions'

export const metadata = {
  title: 'Buat Trip Baru | ADVENTURE',
}

export default function NewTripPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Buat Trip Baru</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Lengkapi formulir di bawah untuk mendaftarkan rute, paket harga, rencana perjalanan harian, dan galeri gambar trip baru.
        </p>
      </div>

      <TripForm onSubmitAction={createTripAction} submitLabel="Buat Perjalanan Baru" />
    </div>
  )
}

import { z } from 'zod'

/**
 * Zod schema for validation of pricing packages.
 */
export const TripPackageSchema = z.object({
  name: z.string().min(2, { message: 'Nama paket minimal 2 karakter' }).trim(),
  price: z.preprocess(
    (val) => Number(val),
    z.number().min(0, { message: 'Harga paket harus bernilai positif' })
  ),
  description: z.string().optional().nullable(),
})

/**
 * Zod schema for validation of Trip Info Items (Inclusion, Exclusion, Requirement).
 */
export const TripInfoItemSchema = z.object({
  type: z.enum(['INCLUSION', 'EXCLUSION', 'REQUIREMENT']),
  content: z.string().min(1, { message: 'Isi informasi tidak boleh kosong' }).trim(),
})

/**
 * Zod schema for validation of FAQs.
 */
export const TripFaqSchema = z.object({
  question: z.string().min(5, { message: 'Pertanyaan minimal 5 karakter' }).trim(),
  answer: z.string().min(5, { message: 'Jawaban minimal 5 karakter' }).trim(),
  sortOrder: z.preprocess((val) => Number(val || 0), z.number().default(0)),
})

/**
 * Zod schema for validation of daily itineraries.
 */
export const ItinerarySchema = z.object({
  dayNumber: z.preprocess((val) => Number(val), z.number().min(1)),
  title: z.string().min(3, { message: 'Judul hari minimal 3 karakter' }).trim(),
  description: z.string().min(5, { message: 'Deskripsi aktivitas minimal 5 karakter' }).trim(),
  startTime: z.string().optional().nullable(),
  endTime: z.string().optional().nullable(),
  sortOrder: z.preprocess((val) => Number(val || 0), z.number().default(0)),
})

/**
 * Zod schema for validation of creating/updating a Trip.
 */
export const TripSchema = z.object({
  title: z.string().min(5, { message: 'Judul trip minimal 5 karakter' }).trim(),
  destination: z.string().min(2, { message: 'Destinasi minimal 2 karakter' }).trim(),
  description: z.string().min(10, { message: 'Deskripsi minimal 10 karakter' }).trim(),
  meetingPoint: z.string().min(2, { message: 'Titik kumpul minimal 2 karakter' }).trim(),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Tanggal mulai tidak valid',
  }),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Tanggal selesai tidak valid',
  }),
  quota: z.preprocess(
    (val) => Number(val),
    z.number().int().min(1, { message: 'Kuota minimal 1 pax' })
  ),
  status: z.enum(['DRAFT', 'OPEN_BOOKING', 'FULL_BOOKED', 'ONGOING', 'COMPLETED', 'CANCELLED']),
  packages: z.array(TripPackageSchema).min(1, { message: 'Pilih minimal satu paket harga' }),
  itineraries: z.array(ItinerarySchema).default([]),
  infoItems: z.array(TripInfoItemSchema).default([]),
  faqs: z.array(TripFaqSchema).default([]),
  imageIds: z.array(z.string().uuid()).default([]), // Polymorphic media association IDs
})

export type TripInput = z.infer<typeof TripSchema>

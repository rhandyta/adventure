'use server'

/* eslint-disable @typescript-eslint/no-explicit-any */

import { cookies, headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { verifyAccessToken } from '@/lib/jwt'
import { createAuditLog } from '@/features/audit/services'
import { TripSchema } from './schemas'
import { createTrip, updateTrip, deleteTrip } from './services'

/**
 * Helper: Validates user session and role authorization.
 */
async function authorizeStaff() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value

  if (!token) {
    throw new Error('Unauthorized')
  }

  const payload = await verifyAccessToken(token)
  if (!payload) {
    throw new Error('Sesi kedaluwarsa, silakan masuk kembali.')
  }

  const isStaff = payload.roles.includes('SUPER_ADMIN') || payload.roles.includes('ADMIN_OPERASIONAL')
  if (!isStaff) {
    throw new Error('Akses ditolak. Peran Anda tidak diizinkan melakukan aksi ini.')
  }

  return payload
}

/**
 * Server Action: Creates a new open trip with its packages, itinerary, info items, and FAQs.
 */
export async function createTripAction(prevState: any, formData: FormData) {
  try {
    const staff = await authorizeStaff()

    const rawJson = formData.get('jsonData')
    if (!rawJson || typeof rawJson !== 'string') {
      return { success: false, error: 'Data form tidak valid.' }
    }

    const payload = JSON.parse(rawJson)
    const result = TripSchema.safeParse(payload)

    if (!result.success) {
      const errorMsg = result.error.issues.map((e) => e.message).join(', ')
      return { success: false, error: errorMsg }
    }

    const trip = await createTrip(result.data, staff.userId)

    // Audit log
    const headerStore = await headers()
    const ipAddress = headerStore.get('x-forwarded-for') || '127.0.0.1'
    const userAgent = headerStore.get('user-agent') || 'Unknown'

    await createAuditLog({
      userId: staff.userId,
      action: 'TRIP_CREATE',
      entityName: 'Trip',
      entityId: trip.id,
      newValues: result.data as any,
      ipAddress,
      userAgent,
    })

    revalidatePath('/dashboard/trips')
    revalidatePath('/trips')

    return { success: true, tripId: trip.id }
  } catch (err: any) {
    console.error('Failed to create trip:', err)
    return { success: false, error: err.message || 'Gagal membuat trip.' }
  }
}

/**
 * Server Action: Updates an existing open trip.
 */
export async function updateTripAction(tripId: string, prevState: any, formData: FormData) {
  try {
    const staff = await authorizeStaff()

    const rawJson = formData.get('jsonData')
    if (!rawJson || typeof rawJson !== 'string') {
      return { success: false, error: 'Data form tidak valid.' }
    }

    const payload = JSON.parse(rawJson)
    const result = TripSchema.safeParse(payload)

    if (!result.success) {
      const errorMsg = result.error.issues.map((e) => e.message).join(', ')
      return { success: false, error: errorMsg }
    }

    const trip = await updateTrip(tripId, result.data, staff.userId)

    // Audit log
    const headerStore = await headers()
    const ipAddress = headerStore.get('x-forwarded-for') || '127.0.0.1'
    const userAgent = headerStore.get('user-agent') || 'Unknown'

    await createAuditLog({
      userId: staff.userId,
      action: 'TRIP_UPDATE',
      entityName: 'Trip',
      entityId: trip.id,
      newValues: result.data as any,
      ipAddress,
      userAgent,
    })

    revalidatePath('/dashboard/trips')
    revalidatePath(`/dashboard/trips/${tripId}/edit`)
    revalidatePath('/trips')
    revalidatePath(`/trips/${trip.slug}`)

    return { success: true }
  } catch (err: any) {
    console.error('Failed to update trip:', err)
    return { success: false, error: err.message || 'Gagal mengubah trip.' }
  }
}

/**
 * Server Action: Soft-deletes a trip.
 */
export async function deleteTripAction(tripId: string) {
  try {
    const staff = await authorizeStaff()

    await deleteTrip(tripId, staff.userId)

    // Audit log
    const headerStore = await headers()
    const ipAddress = headerStore.get('x-forwarded-for') || '127.0.0.1'
    const userAgent = headerStore.get('user-agent') || 'Unknown'

    await createAuditLog({
      userId: staff.userId,
      action: 'TRIP_DELETE',
      entityName: 'Trip',
      entityId: tripId,
      ipAddress,
      userAgent,
    })

    revalidatePath('/dashboard/trips')
    revalidatePath('/trips')

    return { success: true }
  } catch (err: any) {
    console.error('Failed to delete trip:', err)
    return { success: false, error: err.message || 'Gagal menghapus trip.' }
  }
}

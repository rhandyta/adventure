/* eslint-disable @typescript-eslint/no-explicit-any */
import prisma from '@/lib/prisma'
import { TripInput } from './schemas'
import { Prisma } from '@prisma/client'

const MONTHS = [
  'januari',
  'februari',
  'maret',
  'april',
  'mei',
  'juni',
  'juli',
  'agustus',
  'september',
  'oktober',
  'november',
  'desember',
]

/**
 * Normalizes title into a clean URL slug.
 */
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/[^\w\-]+/g, '') // Remove all non-word chars
    .replace(/\-\-+/g, '-') // Replace multiple - with single -
    .replace(/^-+/, '') // Trim - from start
    .replace(/-+$/, '') // Trim - from end
}

/**
 * Generates a unique slug for a Trip.
 * Collision Strategy: Appends numerical suffix (-2, -3, -4) if collision occurs.
 */
export async function generateUniqueSlug(title: string, startDate: Date): Promise<string> {
  const titleSlug = slugify(title)
  const monthName = MONTHS[startDate.getMonth()]
  const year = startDate.getFullYear()
  const baseSlug = `open-trip-${titleSlug}-${monthName}-${year}`

  let slug = baseSlug
  let counter = 1

  while (true) {
    const existing = await prisma.trip.findFirst({
      where: { slug },
    })

    if (!existing) {
      break
    }

    counter++
    slug = `${baseSlug}-${counter}`
  }

  return slug
}

/**
 * Calculates remaining available seats for a trip dynamically from active bookings.
 */
export async function calculateAvailableQuota(tripId: string): Promise<number> {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, deletedAt: null },
  })

  if (!trip) {
    return 0
  }

  // Active bookings check
  const activeBookings = await prisma.booking.findMany({
    where: {
      tripId: tripId,
      bookingStatus: 'ACTIVE',
      paymentStatus: {
        in: ['PAID', 'PENDING_PAYMENT', 'WAITING_VERIFICATION'],
      },
      expiredAt: {
        gt: new Date(),
      },
      deletedAt: null,
    },
  })

  const bookedPax = activeBookings.reduce((sum, booking) => sum + booking.totalPax, 0)
  return Math.max(0, trip.quota - bookedPax)
}

/**
 * Fetches all active (non-soft-deleted) trips.
 */
export async function getTripsList(filters?: { status?: any; destination?: string }) {
  const whereClause: any = { deletedAt: null }

  if (filters?.status) {
    whereClause.status = filters.status
  }
  if (filters?.destination) {
    whereClause.destination = {
      contains: filters.destination,
    }
  }

  const trips = await prisma.trip.findMany({
    where: whereClause,
    include: {
      tripPackages: true,
    },
    orderBy: {
      startDate: 'asc',
    },
  })

  // Attach dynamic available quota to each trip
  const tripsWithQuota = await Promise.all(
    trips.map(async (trip) => {
      const availableQuota = await calculateAvailableQuota(trip.id)
      return {
        ...trip,
        availableQuota,
      }
    })
  )

  return tripsWithQuota
}

/**
 * Fetches details of a single trip by its slug.
 * Includes packages, itineraries, FAQs, info items, and polymorphic media gallery.
 */
export async function getTripBySlug(slug: string) {
  const trip = await prisma.trip.findFirst({
    where: {
      slug,
      deletedAt: null,
    },
    include: {
      itineraries: {
        orderBy: {
          dayNumber: 'asc',
        },
      },
      tripPackages: {
        orderBy: {
          price: 'asc',
        },
      },
      tripInfoItems: true,
      tripFaqs: {
        orderBy: {
          sortOrder: 'asc',
        },
      },
    },
  })

  if (!trip) return null

  // Fetch polymorphic media gallery
  const gallery = await prisma.media.findMany({
    where: {
      entityType: 'TRIP',
      entityId: trip.id,
    },
    orderBy: {
      sortOrder: 'asc',
    },
  })

  const availableQuota = await calculateAvailableQuota(trip.id)

  return {
    ...trip,
    availableQuota,
    gallery,
  }
}

/**
 * Fetches details of a single trip by its ID.
 */
export async function getTripById(id: string) {
  const trip = await prisma.trip.findFirst({
    where: {
      id,
      deletedAt: null,
    },
    include: {
      itineraries: {
        orderBy: {
          dayNumber: 'asc',
        },
      },
      tripPackages: {
        orderBy: {
          price: 'asc',
        },
      },
      tripInfoItems: true,
      tripFaqs: {
        orderBy: {
          sortOrder: 'asc',
        },
      },
    },
  })

  if (!trip) return null

  const gallery = await prisma.media.findMany({
    where: {
      entityType: 'TRIP',
      entityId: trip.id,
    },
    orderBy: {
      sortOrder: 'asc',
    },
  })

  const availableQuota = await calculateAvailableQuota(trip.id)

  return {
    ...trip,
    availableQuota,
    gallery,
  }
}

/**
 * Database transaction to create a new trip and its relations.
 */
export async function createTrip(data: TripInput, createdByUserId: string) {
  const startDate = new Date(data.startDate)
  const endDate = new Date(data.endDate)

  // Generate unique slug
  const slug = await generateUniqueSlug(data.title, startDate)

  return await prisma.$transaction(async (tx) => {
    // 1. Create Trip row
    const trip = await tx.trip.create({
      data: {
        slug,
        title: data.title,
        destination: data.destination,
        description: data.description,
        meetingPoint: data.meetingPoint,
        startDate,
        endDate,
        quota: data.quota,
        status: data.status,
        createdByUserId,
      },
    })

    // 2. Create Trip Packages
    if (data.packages.length > 0) {
      await tx.tripPackage.createMany({
        data: data.packages.map((pkg) => ({
          tripId: trip.id,
          name: pkg.name,
          price: new Prisma.Decimal(pkg.price),
          description: pkg.description || null,
        })),
      })
    }

    // 3. Create Itineraries
    if (data.itineraries.length > 0) {
      await tx.itinerary.createMany({
        data: data.itineraries.map((it) => ({
          tripId: trip.id,
          dayNumber: it.dayNumber,
          title: it.title,
          description: it.description,
          startTime: it.startTime || null,
          endTime: it.endTime || null,
          sortOrder: it.sortOrder,
        })),
      })
    }

    // 4. Create Trip Info Items
    if (data.infoItems.length > 0) {
      await tx.tripInfoItem.createMany({
        data: data.infoItems.map((item) => ({
          tripId: trip.id,
          type: item.type,
          content: item.content,
        })),
      })
    }

    // 5. Create FAQs
    if (data.faqs.length > 0) {
      await tx.tripFaq.createMany({
        data: data.faqs.map((faq) => ({
          tripId: trip.id,
          question: faq.question,
          answer: faq.answer,
          sortOrder: faq.sortOrder,
        })),
      })
    }

    // 6. Link Polymorphic Media assets
    if (data.imageIds.length > 0) {
      await tx.media.updateMany({
        where: {
          id: { in: data.imageIds },
          entityType: 'TRIP',
        },
        data: {
          entityId: trip.id,
        },
      })
    }

    return trip
  })
}

/**
 * Database transaction to update a trip and replace its relations.
 */
export async function updateTrip(tripId: string, data: TripInput, updatedByUserId: string) {
  const startDate = new Date(data.startDate)
  const endDate = new Date(data.endDate)

  // Fetch current trip to check if slug needs updating
  const currentTrip = await prisma.trip.findFirst({
    where: { id: tripId, deletedAt: null },
  })

  if (!currentTrip) {
    throw new Error('Trip tidak ditemukan.')
  }

  let slug = currentTrip.slug
  if (currentTrip.title !== data.title || currentTrip.startDate.getTime() !== startDate.getTime()) {
    slug = await generateUniqueSlug(data.title, startDate)
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Update Trip row
    const trip = await tx.trip.update({
      where: { id: tripId },
      data: {
        slug,
        title: data.title,
        destination: data.destination,
        description: data.description,
        meetingPoint: data.meetingPoint,
        startDate,
        endDate,
        quota: data.quota,
        status: data.status,
        updatedByUserId,
      },
    })

    // 2. Refresh Packages: delete existing and create new ones
    await tx.tripPackage.deleteMany({ where: { tripId } })
    if (data.packages.length > 0) {
      await tx.tripPackage.createMany({
        data: data.packages.map((pkg) => ({
          tripId,
          name: pkg.name,
          price: new Prisma.Decimal(pkg.price),
          description: pkg.description || null,
        })),
      })
    }

    // 3. Refresh Itineraries
    await tx.itinerary.deleteMany({ where: { tripId } })
    if (data.itineraries.length > 0) {
      await tx.itinerary.createMany({
        data: data.itineraries.map((it) => ({
          tripId,
          dayNumber: it.dayNumber,
          title: it.title,
          description: it.description,
          startTime: it.startTime || null,
          endTime: it.endTime || null,
          sortOrder: it.sortOrder,
        })),
      })
    }

    // 4. Refresh Info Items
    await tx.tripInfoItem.deleteMany({ where: { tripId } })
    if (data.infoItems.length > 0) {
      await tx.tripInfoItem.createMany({
        data: data.infoItems.map((item) => ({
          tripId,
          type: item.type,
          content: item.content,
        })),
      })
    }

    // 5. Refresh FAQs
    await tx.tripFaq.deleteMany({ where: { tripId } })
    if (data.faqs.length > 0) {
      await tx.tripFaq.createMany({
        data: data.faqs.map((faq) => ({
          tripId,
          question: faq.question,
          answer: faq.answer,
          sortOrder: faq.sortOrder,
        })),
      })
    }

    // 6. Reset old media mapping and apply new mapping
    await tx.media.updateMany({
      where: { entityType: 'TRIP', entityId: tripId },
      data: { entityId: '' }, // unlink old
    })

    if (data.imageIds.length > 0) {
      await tx.media.updateMany({
        where: {
          id: { in: data.imageIds },
          entityType: 'TRIP',
        },
        data: {
          entityId: tripId,
        },
      })
    }

    return trip
  })
}

/**
 * Soft-deletes a trip by setting deletedAt.
 */
export async function deleteTrip(tripId: string, updatedByUserId: string) {
  await prisma.trip.update({
    where: { id: tripId },
    data: {
      deletedAt: new Date(),
      updatedByUserId,
    },
  })
}

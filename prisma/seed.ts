/* eslint-disable @typescript-eslint/no-explicit-any */
import prisma from '../lib/prisma'
import { Prisma } from '@prisma/client'
import { argon2id } from 'hash-wasm'
import { randomBytes } from 'crypto'

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  return await argon2id({
    password,
    salt: new Uint8Array(salt),
    iterations: 3,
    memorySize: 65536,
    parallelism: 4,
    hashLength: 32,
    outputType: 'encoded',
  })
}

async function main() {
  const isProduction = process.env.NODE_ENV === 'production'

  if (isProduction) {
    console.log('Detected PRODUCTION environment. Destructive cleanup bypassed.')
  } else {
    console.log('Detected DEVELOPMENT environment. Clearing existing database records...')
    await prisma.userRole.deleteMany()
    await prisma.rolePermission.deleteMany()
    await prisma.session.deleteMany()
    await prisma.auditLog.deleteMany()
    await prisma.user.deleteMany()
    await prisma.role.deleteMany()
    await prisma.permission.deleteMany()
  }

  console.log('Seeding Permissions...')
  const permissionsList = [
    { code: 'USER_VIEW', description: 'Melihat data pengguna staff' },
    { code: 'USER_MANAGE', description: 'Mengelola staff dan menetapkan role' },
    { code: 'TRIP_CREATE', description: 'Membuat draf trip baru' },
    { code: 'TRIP_EDIT', description: 'Mengubah isi trip dan itinerary' },
    { code: 'TRIP_DELETE', description: 'Menghapus/soft-delete trip' },
    { code: 'TRIP_PUBLISH', description: 'Mempublikasikan trip agar bisa dipesan' },
    { code: 'BOOKING_VIEW', description: 'Melihat data pesanan' },
    { code: 'BOOKING_CREATE', description: 'Membuat pesanan trip' },
    { code: 'BOOKING_CANCEL', description: 'Membatalkan pesanan' },
    { code: 'BOOKING_MANAGE', description: 'Mengubah status pesanan secara paksa' },
    { code: 'PAYMENT_UPLOAD', description: 'Mengunggah bukti transfer pembayaran' },
    { code: 'PAYMENT_VERIFY', description: 'Memverifikasi bukti transfer pembayaran' },
    { code: 'VENDOR_MANAGE', description: 'Mengelola database vendor mitra' },
    { code: 'VENDOR_CONTRACT', description: 'Membuat kontrak pengeluaran vendor per trip' },
    { code: 'EXPENSE_LOG', description: 'Mencatat pengeluaran operasional di lapangan' },
    { code: 'EXPENSE_APPROVE', description: 'Menyetujui klaim pengeluaran operasional' },
    { code: 'REPORT_VIEW', description: 'Melihat laporan laba rugi dan keuangan global' },
    { code: 'CRM_VIEW', description: 'Melihat data CRM kontak dan feedback pelanggan' },
    { code: 'AUDIT_LOG_VIEW', description: 'Melihat catatan audit log aktivitas sistem' },
  ]

  const permissions: Record<string, any> = {}
  for (const perm of permissionsList) {
    permissions[perm.code] = await prisma.permission.upsert({
      where: { code: perm.code },
      update: {},
      create: perm,
    })
  }

  console.log('Seeding Roles...')
  const rolesList = [
    { name: 'SUPER_ADMIN', description: 'Hak akses penuh administratif dan finansial' },
    { name: 'ADMIN_OPERASIONAL', description: 'Mengelola operasional perjalanan, vendor, dan pesanan' },
    { name: 'TOUR_LEADER', description: 'Memandu perjalanan di lapangan dan melaporkan biaya' },
    { name: 'CUSTOMER', description: 'Pelanggan umum yang memesan trip' },
  ]

  const roles: Record<string, any> = {}
  for (const r of rolesList) {
    roles[r.name] = await prisma.role.upsert({
      where: { name: r.name },
      update: {},
      create: r,
    })
  }

  console.log('Mapping Permissions to Roles...')
  // SUPER_ADMIN has all permissions
  for (const permCode of Object.keys(permissions)) {
    const exists = await prisma.rolePermission.findFirst({
      where: {
        roleId: roles['SUPER_ADMIN'].id,
        permissionId: permissions[permCode].id,
      },
    })
    if (!exists) {
      await prisma.rolePermission.create({
        data: {
          roleId: roles['SUPER_ADMIN'].id,
          permissionId: permissions[permCode].id,
        },
      })
    }
  }

  // ADMIN_OPERASIONAL permissions
  const adminOpsPermissions = [
    'USER_VIEW', 'TRIP_CREATE', 'TRIP_EDIT', 'TRIP_DELETE', 'TRIP_PUBLISH',
    'BOOKING_VIEW', 'BOOKING_CREATE', 'BOOKING_CANCEL', 'BOOKING_MANAGE',
    'PAYMENT_VERIFY', 'VENDOR_MANAGE', 'VENDOR_CONTRACT',
    'EXPENSE_LOG', 'EXPENSE_APPROVE', 'REPORT_VIEW', 'CRM_VIEW'
  ]
  for (const code of adminOpsPermissions) {
    const exists = await prisma.rolePermission.findFirst({
      where: {
        roleId: roles['ADMIN_OPERASIONAL'].id,
        permissionId: permissions[code].id,
      },
    })
    if (!exists) {
      await prisma.rolePermission.create({
        data: {
          roleId: roles['ADMIN_OPERASIONAL'].id,
          permissionId: permissions[code].id,
        },
      })
    }
  }

  // TOUR_LEADER permissions
  const tourLeaderPermissions = ['BOOKING_VIEW', 'EXPENSE_LOG']
  for (const code of tourLeaderPermissions) {
    const exists = await prisma.rolePermission.findFirst({
      where: {
        roleId: roles['TOUR_LEADER'].id,
        permissionId: permissions[code].id,
      },
    })
    if (!exists) {
      await prisma.rolePermission.create({
        data: {
          roleId: roles['TOUR_LEADER'].id,
          permissionId: permissions[code].id,
        },
      })
    }
  }

  // CUSTOMER permissions
  const customerPermissions = ['BOOKING_CREATE', 'BOOKING_CANCEL', 'PAYMENT_UPLOAD']
  for (const code of customerPermissions) {
    const exists = await prisma.rolePermission.findFirst({
      where: {
        roleId: roles['CUSTOMER'].id,
        permissionId: permissions[code].id,
      },
    })
    if (!exists) {
      await prisma.rolePermission.create({
        data: {
          roleId: roles['CUSTOMER'].id,
          permissionId: permissions[code].id,
        },
      })
    }
  }

  console.log('Seeding Default Super Admin User...')
  const adminEmail = 'admin@opentrip.com'
  const existingAdmin = await prisma.user.findFirst({
    where: { email: adminEmail },
  })

  if (!existingAdmin) {
    const passwordHash = await hashPassword('password123')
    const defaultAdmin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        name: 'Super Admin',
        phone: '081234567890',
        status: 'ACTIVE',
      },
    })

    await prisma.userRole.create({
      data: {
        userId: defaultAdmin.id,
        roleId: roles['SUPER_ADMIN'].id,
      },
    })
    console.log('Default Super Admin seeded successfully.')
  } else {
    console.log('Super Admin user already exists. Skipping user seeding.')
  }

  // Seed Mock Trips & Content
  const adminUser = existingAdmin || (await prisma.user.findFirst({ where: { email: adminEmail } }))
  if (adminUser) {
    const existingTrip = await prisma.trip.findFirst()
    if (!existingTrip) {
      console.log('Seeding Mock Trips and Content...')

      const bromoStartDate = new Date()
      bromoStartDate.setDate(bromoStartDate.getDate() + 30) // 30 days from now
      const bromoEndDate = new Date(bromoStartDate)
      bromoEndDate.setDate(bromoEndDate.getDate() + 2) // 3D2N

      // 1. Seed Bromo Trip
      const bromo = await prisma.trip.create({
        data: {
          slug: 'open-trip-bromo-sunrise-premium-juli-2026',
          title: 'Open Trip Bromo Sunrise Premium',
          destination: 'Bromo, Malang',
          description: 'Nikmati keindahan Golden Sunrise Penanjakan Bromo, menjelajahi hamparan Pasir Berbisik, mendaki Kawah Bromo yang megah, serta berswafoto di Bukit Teletubbies yang hijau menyegarkan.',
          meetingPoint: 'Stasiun Malang Kota Baru',
          startDate: bromoStartDate,
          endDate: bromoEndDate,
          quota: 15,
          status: 'OPEN_BOOKING',
          createdByUserId: adminUser.id,
        },
      })

      // Packages
      await prisma.tripPackage.createMany({
        data: [
          {
            tripId: bromo.id,
            name: 'Homestay Sharing Room',
            price: new Prisma.Decimal(750000),
            description: 'Akomodasi homestay bersih, 1 kamar isi 3 orang. Cocok untuk solo traveler.',
          },
          {
            tripId: bromo.id,
            name: 'Hotel Private Room',
            price: new Prisma.Decimal(1250000),
            description: 'Kamar hotel privat untuk 2 orang (twin bed atau double bed).',
          },
        ],
      })

      // Itineraries
      await prisma.itinerary.createMany({
        data: [
          {
            tripId: bromo.id,
            dayNumber: 1,
            title: 'Penjemputan & Perjalanan Ke Tengger',
            description: 'Penjemputan peserta di meeting point Stasiun Malang. Perjalanan menuju homestay di kawasan Tengger. Check-in, makan malam bersama, dan istirahat untuk persiapan tracking dini hari.',
            startTime: '19:00',
            endTime: '22:00',
            sortOrder: 1,
          },
          {
            tripId: bromo.id,
            dayNumber: 2,
            title: 'Sunrise Penanjakan & Penjelajahan Bromo',
            description: 'Bangun pukul 02:00 dini hari. Menaiki Jeep 4x4 menuju Sunrise Point Penanjakan untuk melihat Golden Sunrise Bromo. Dilanjutkan menjelajahi Kawah Bromo, Pasir Berbisik, dan Bukit Teletubbies. Siang hari kembali ke homestay untuk makan siang dan istirahat.',
            startTime: '02:00',
            endTime: '13:00',
            sortOrder: 2,
          },
          {
            tripId: bromo.id,
            dayNumber: 3,
            title: 'Sunrise Tambahan & Kepulangan ke Malang',
            description: 'Makan pagi di homestay, bersiap check-out. Perjalanan kembali ke Kota Malang. Singgah di pusat oleh-oleh khas Malang. Pengantaran kembali ke Stasiun Malang. Trip selesai.',
            startTime: '08:00',
            endTime: '14:00',
            sortOrder: 3,
          },
        ],
      })

      // Info Items
      await prisma.tripInfoItem.createMany({
        data: [
          { tripId: bromo.id, type: 'INCLUSION', content: 'Transportasi AC Malang - Bromo PP' },
          { tripId: bromo.id, type: 'INCLUSION', content: 'Sewa Jeep Bromo 4x4' },
          { tripId: bromo.id, type: 'INCLUSION', content: 'Tiket masuk Taman Nasional Bromo Tengger Semeru' },
          { tripId: bromo.id, type: 'INCLUSION', content: 'Homestay / Akomodasi 2 malam' },
          { tripId: bromo.id, type: 'INCLUSION', content: 'Makan 4x selama trip' },
          { tripId: bromo.id, type: 'EXCLUSION', content: 'Pengeluaran pribadi luar itinerary' },
          { tripId: bromo.id, type: 'EXCLUSION', content: 'Sewa Kuda di Bromo' },
          { tripId: bromo.id, type: 'EXCLUSION', content: 'Tipping driver & guide sukarela' },
          { tripId: bromo.id, type: 'REQUIREMENT', content: 'Membawa jaket tebal dan pakaian hangat (suhu mencapai 5-10 derajat)' },
          { tripId: bromo.id, type: 'REQUIREMENT', content: 'Membawa obat-obatan pribadi dan masker' },
        ],
      })

      // FAQs
      await prisma.tripFaq.createMany({
        data: [
          {
            tripId: bromo.id,
            question: 'Apakah open trip ini cocok untuk anak-anak?',
            answer: 'Bisa untuk anak usia di atas 5 tahun dengan pengawasan ekstra dari orang tua karena suhu udara dingin dan medan trekking berpasir.',
            sortOrder: 1,
          },
          {
            tripId: bromo.id,
            question: 'Bagaimana jika saya daftar sendirian (Solo Traveler)?',
            answer: 'Tentu bisa! Anda akan bergabung dengan peserta lainnya dan dapat memilih paket Homestay Sharing Room.',
            sortOrder: 2,
          },
        ],
      })

      // 2. Seed Labuan Bajo Trip
      const bajoStartDate = new Date()
      bajoStartDate.setDate(bajoStartDate.getDate() + 45) // 45 days from now
      const bajoEndDate = new Date(bajoStartDate)
      bajoEndDate.setDate(bajoEndDate.getDate() + 3) // 4D3N

      const bajo = await prisma.trip.create({
        data: {
          slug: 'open-trip-labuan-bajo-phinisi-luxury-cruise-agustus-2026',
          title: 'Open Trip Labuan Bajo Phinisi Luxury Cruise',
          destination: 'Labuan Bajo, NTT',
          description: 'Rasakan petualangan sailing liveaboard mewah selama 4 hari 3 malam di Kepulauan Komodo menggunakan kapal Phinisi semi-luxury. Mengunjungi Pulau Padar, Pantai Pink, Manta Point, dan melihat Komodo dari dekat.',
          meetingPoint: 'Pelabuhan Labuan Bajo',
          startDate: bajoStartDate,
          endDate: bajoEndDate,
          quota: 12,
          status: 'DRAFT',
          createdByUserId: adminUser.id,
        },
      })

      // Packages
      await prisma.tripPackage.createMany({
        data: [
          {
            tripId: bajo.id,
            name: 'Deluxe Cabin Private Room',
            price: new Prisma.Decimal(4500000),
            description: 'Kamar kabin ber-AC privat dengan tempat tidur double bed dan pemandangan laut.',
          },
        ],
      })

      // Itineraries
      await prisma.itinerary.createMany({
        data: [
          {
            tripId: bajo.id,
            dayNumber: 1,
            title: 'Pulau Kelor & Pulau Kalong',
            description: 'Penjemputan di bandara Labuan Bajo, boarding kapal. Berlayar menuju Pulau Kelor untuk trekking ringan melihat panorama laut. Sore hari menikmati pemandangan ribuan kelelawar terbang di Pulau Kalong.',
            startTime: '10:00',
            endTime: '19:00',
            sortOrder: 1,
          },
          {
            tripId: bajo.id,
            dayNumber: 2,
            title: 'Pulau Padar & Pink Beach',
            description: 'Trekking pagi hari di Pulau Padar untuk menyaksikan pemandangan tiga teluk ikonik saat matahari terbit. Dilanjutkan berenang dan bersantai di pasir merah muda Pink Beach yang menakjubkan.',
            startTime: '05:00',
            endTime: '15:00',
            sortOrder: 2,
          },
        ],
      })

      // Info Items
      await prisma.tripInfoItem.createMany({
        data: [
          { tripId: bajo.id, type: 'INCLUSION', content: 'Kapal Phinisi AC selama 4 hari 3 malam' },
          { tripId: bajo.id, type: 'INCLUSION', content: 'Makan pagi, siang, malam fresh di kapal' },
          { tripId: bajo.id, type: 'INCLUSION', content: 'Alat snorkeling (masker & snorkel)' },
          { tripId: bajo.id, type: 'INCLUSION', content: 'Dokumentasi premium (Gopro, Mirrorless, Drone)' },
          { tripId: bajo.id, type: 'EXCLUSION', content: 'Tiket pesawat menuju Labuan Bajo' },
          { tripId: bajo.id, type: 'EXCLUSION', content: 'Tiket masuk Taman Nasional Komodo (WNI & WNA)' },
          { tripId: bajo.id, type: 'REQUIREMENT', content: 'Menyiapkan pakaian renang dan pakaian trekking ringan' },
          { tripId: bajo.id, type: 'REQUIREMENT', content: 'Membawa sunblock SPF tinggi' },
        ],
      })

      console.log('Mock Trips and Content seeded successfully.')
    }
  }

  console.log('Seeding Completed Successfully!')
  console.log('Admin Credentials:')
  console.log('Email   : admin@opentrip.com')
  console.log('Password: password123 (Change this in production)')
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

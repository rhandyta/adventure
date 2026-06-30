/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyAccessToken } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

export async function POST(request: NextRequest) {
  try {
    // 1. Authorize user
    const cookieStore = await cookies()
    const token = cookieStore.get('access_token')?.value
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const payload = await verifyAccessToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Sesi kedaluwarsa, silakan masuk kembali' }, { status: 401 })
    }

    const isStaff = payload.roles.includes('SUPER_ADMIN') || payload.roles.includes('ADMIN_OPERASIONAL')
    if (!isStaff) {
      return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 })
    }

    // 2. Parse request formData
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'Tidak ada file diunggah' }, { status: 400 })
    }

    // 3. Save to local public/uploads directory
    const cleanFilename = `${Date.now()}-${file.name.replace(/\s+/g, '-')}`
    const uploadDir = join(process.cwd(), 'public', 'uploads')
    
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const filePath = join(uploadDir, cleanFilename)
    await writeFile(filePath, buffer)

    // 4. Create database record
    const media = await prisma.media.create({
      data: {
        entityType: 'TRIP',
        entityId: '', // Initially unlinked/orphaned
        filename: file.name,
        mimeType: file.type,
        fileSize: file.size,
        url: `/uploads/${cleanFilename}`,
        storageProvider: 'LOCAL',
        uploadedByUserId: payload.userId,
        isPrimary: false,
        sortOrder: 0,
      },
    })

    return NextResponse.json({
      success: true,
      mediaId: media.id,
      url: media.url,
    })
  } catch (error: any) {
    console.error('File upload failed:', error)
    return NextResponse.json({ error: 'Gagal mengunggah file' }, { status: 500 })
  }
}

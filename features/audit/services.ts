import prisma from '@/lib/prisma'
import { Prisma } from '@prisma/client'

interface CreateAuditLogInput {
  userId?: string | null
  action: string
  entityName: string
  entityId: string
  oldValues?: Prisma.InputJsonValue | null
  newValues?: Prisma.InputJsonValue | null
  ipAddress?: string | null
  userAgent?: string | null
}

/**
 * Service function to create an AuditLog entry in the database.
 * Sanitizes JSON payloads and handles potential exceptions gracefully.
 */
export async function createAuditLog(data: CreateAuditLogInput) {
  try {
    return await prisma.auditLog.create({
      data: {
        userId: data.userId || null,
        action: data.action,
        entityName: data.entityName,
        entityId: data.entityId,
        oldValues: data.oldValues ? JSON.parse(JSON.stringify(data.oldValues)) : null,
        newValues: data.newValues ? JSON.parse(JSON.stringify(data.newValues)) : null,
        ipAddress: data.ipAddress || null,
        userAgent: data.userAgent || null,
      },
    })
  } catch (error) {
    console.error('Failed to write audit log:', error)
  }
}

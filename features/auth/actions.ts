'use server'

/* eslint-disable @typescript-eslint/no-explicit-any */

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { sha256Hash } from '@/lib/crypto'
import { signAccessToken, generateRefreshToken, verifyAccessToken } from '@/lib/jwt'
import {
  getUserByEmail,
  verifyPassword,
  createUser,
  createSession,
  revokeSessionByHash,
  updateUserRoles,
} from './services'
import { LoginSchema, RegisterSchema, UpdateUserRolesSchema } from './schemas'
import { createAuditLog } from '@/features/audit/services'
import prisma from '@/lib/prisma'

export interface ActionState {
  success: boolean
  errors?: Record<string, string[]>
  error?: string
  message?: string
}

/**
 * Server Action: Registers a new Customer.
 */
export async function signUpAction(prevState: any, formData: FormData): Promise<ActionState> {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const name = formData.get('name') as string
  const phone = formData.get('phone') as string

  // 1. Validate fields with Zod
  const validatedFields = RegisterSchema.safeParse({ email, password, name, phone })
  if (!validatedFields.success) {
    return {
      success: false,
      errors: validatedFields.error.flatten().fieldErrors,
    }
  }

  try {
    // 2. Check if email already exists
    const existingUser = await getUserByEmail(email)
    if (existingUser) {
      return {
        success: false,
        error: 'Email sudah terdaftar. Silakan gunakan email lain.',
      }
    }

    // 3. Create user in DB
    const user = await createUser(validatedFields.data)

    // 4. Log the registration event in AuditLog
    const headerStore = await headers()
    const ipAddress = headerStore.get('x-forwarded-for') || '127.0.0.1'
    const userAgent = headerStore.get('user-agent') || 'Unknown'

    await createAuditLog({
      userId: user.id,
      action: 'USER_REGISTER',
      entityName: 'User',
      entityId: user.id,
      ipAddress,
      userAgent,
      newValues: { email: user.email, name: user.name, phone: user.phone },
    })

    return {
      success: true,
      message: 'Registrasi berhasil! Silakan masuk.',
    }
  } catch (err: any) {
    console.error('Registration action failed:', err)
    return {
      success: false,
      error: 'Terjadi kesalahan sistem saat mendaftar.',
    }
  }
}

/**
 * Server Action: Authenticates a User.
 */
export async function signInAction(prevState: any, formData: FormData): Promise<ActionState> {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  // 1. Validate fields with Zod
  const validatedFields = LoginSchema.safeParse({ email, password })
  if (!validatedFields.success) {
    return {
      success: false,
      errors: validatedFields.error.flatten().fieldErrors,
    }
  }

  const headerStore = await headers()
  const ipAddress = headerStore.get('x-forwarded-for') || '127.0.0.1'
  const userAgent = headerStore.get('user-agent') || 'Unknown'

  try {
    // 2. Check user credentials
    const user = await getUserByEmail(email)
    if (!user) {
      return {
        success: false,
        error: 'Email atau kata sandi salah.',
      }
    }

    if (user.status !== 'ACTIVE') {
      return {
        success: false,
        error: 'Akun Anda sedang ditangguhkan. Hubungi admin.',
      }
    }

    const isPasswordValid = await verifyPassword(password, user.passwordHash)
    if (!isPasswordValid) {
      // Log failed attempt
      await createAuditLog({
        userId: user.id,
        action: 'USER_LOGIN_FAILED',
        entityName: 'User',
        entityId: user.id,
        ipAddress,
        userAgent,
      })

      return {
        success: false,
        error: 'Email atau kata sandi salah.',
      }
    }

    // 3. Generate high-entropy Refresh Token and compute its hash
    const plaintextRefreshToken = generateRefreshToken()
    const hashedRefreshToken = sha256Hash(plaintextRefreshToken)

    // Set 7 days expiry
    const sessionExpiresAt = new Date()
    sessionExpiresAt.setDate(sessionExpiresAt.getDate() + 7)

    // 4. Create Session row in database
    await createSession({
      userId: user.id,
      refreshTokenHash: hashedRefreshToken,
      userAgent,
      ipAddress,
      expiresAt: sessionExpiresAt,
    })

    // 5. Generate short-lived Access Token
    const userRolesList = user.userRoles.map((ur) => ur.role.name)
    const accessToken = await signAccessToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      roles: userRolesList,
    })

    // 6. Set Cookies
    const cookieStore = await cookies()

    cookieStore.set('access_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60, // 15 mins
      path: '/',
    })

    cookieStore.set('refresh_token', plaintextRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    })

    // 7. Write AuditLog
    await createAuditLog({
      userId: user.id,
      action: 'USER_LOGIN_SUCCESS',
      entityName: 'User',
      entityId: user.id,
      ipAddress,
      userAgent,
    })

    return {
      success: true,
    }
  } catch (err: any) {
    console.error('Login action failed:', err)
    return {
      success: false,
      error: 'Terjadi kesalahan sistem saat masuk.',
    }
  }
}

/**
 * Server Action: Revokes session and clears cookies, then redirects to home.
 */
export async function signOutAction(): Promise<void> {
  try {
    const cookieStore = await cookies()
    const plaintextRefreshToken = cookieStore.get('refresh_token')?.value

    const headerStore = await headers()
    const ipAddress = headerStore.get('x-forwarded-for') || '127.0.0.1'
    const userAgent = headerStore.get('user-agent') || 'Unknown'

    if (plaintextRefreshToken) {
      const hashedRefreshToken = sha256Hash(plaintextRefreshToken)

      // 1. Lookup session and find user
      const session = await prisma.session.findUnique({
        where: { refreshTokenHash: hashedRefreshToken },
      })

      if (session) {
        // 2. Mark session as revoked
        await revokeSessionByHash(hashedRefreshToken)

        // 3. Write AuditLog
        await createAuditLog({
          userId: session.userId,
          action: 'USER_LOGOUT',
          entityName: 'User',
          entityId: session.userId,
          ipAddress,
          userAgent,
        })
      }
    }

    // 4. Clear Cookies
    cookieStore.delete('access_token')
    cookieStore.delete('refresh_token')
  } catch (err) {
    console.error('Logout action failed:', err)
  }
  redirect('/')
}

/**
 * Server Action: Admin role management.
 * Restricted to SUPER_ADMIN only.
 */
export async function updateUserRolesAction(
  targetUserId: string,
  roleNames: string[]
): Promise<ActionState> {
  // 1. Verify caller session
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('access_token')?.value

  if (!accessToken) {
    return { success: false, error: 'Unauthorized: Sesi tidak ditemukan.' }
  }

  const payload = await verifyAccessToken(accessToken)
  if (!payload || !payload.roles.includes('SUPER_ADMIN')) {
    return { success: false, error: 'Forbidden: Hanya Super Admin yang dapat mengubah role.' }
  }

  // 2. Validate input schemas
  const validatedFields = UpdateUserRolesSchema.safeParse({ userId: targetUserId, roleNames })
  if (!validatedFields.success) {
    return {
      success: false,
      errors: validatedFields.error.flatten().fieldErrors,
    }
  }

  try {
    // 3. Fetch target user's current roles for auditing
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        userRoles: {
          include: { role: true },
        },
      },
    })

    if (!targetUser) {
      return { success: false, error: 'User tidak ditemukan.' }
    }

    const oldRoles = targetUser.userRoles.map((ur) => ur.role.name)

    // 4. Fetch Role IDs based on name inputs
    const roles = await prisma.role.findMany({
      where: {
        name: { in: roleNames },
      },
    })

    if (roles.length !== roleNames.length) {
      return { success: false, error: 'Satu atau beberapa Role tidak valid.' }
    }

    const roleIds = roles.map((r) => r.id)

    // 5. Update user roles in database
    await updateUserRoles(targetUserId, roleIds)

    // 6. Write AuditLog
    const headerStore = await headers()
    const ipAddress = headerStore.get('x-forwarded-for') || '127.0.0.1'
    const userAgent = headerStore.get('user-agent') || 'Unknown'

    await createAuditLog({
      userId: payload.userId,
      action: 'USER_ROLE_UPDATE',
      entityName: 'User',
      entityId: targetUserId,
      ipAddress,
      userAgent,
      oldValues: { roles: oldRoles },
      newValues: { roles: roleNames },
    })

    return {
      success: true,
      message: 'Role pengguna berhasil diperbarui.',
    }
  } catch (err: any) {
    console.error('Role update action failed:', err)
    return {
      success: false,
      error: 'Terjadi kesalahan sistem saat memperbarui role.',
    }
  }
}

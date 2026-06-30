import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { sha256Hash } from '@/lib/crypto'
import { signAccessToken, generateRefreshToken } from '@/lib/jwt'
import { getSessionByHash, revokeSessionByHash } from '@/features/auth/services'
import prisma from '@/lib/prisma'

/**
 * Route Handler: POST /api/auth/refresh
 * Handles silent token rotation. Rotates refresh token in cookie and returns new access token.
 */
export async function POST() {
  const cookieStore = await cookies()
  const plaintextRefreshToken = cookieStore.get('refresh_token')?.value

  if (!plaintextRefreshToken) {
    return NextResponse.json({ success: false, error: 'Refresh token missing' }, { status: 401 })
  }

  try {
    const hashedRefreshToken = sha256Hash(plaintextRefreshToken)

    // 1. Fetch active session
    const session = await getSessionByHash(hashedRefreshToken)
    if (!session) {
      // Clear cookies on invalid session
      cookieStore.delete('access_token')
      cookieStore.delete('refresh_token')
      return NextResponse.json({ success: false, error: 'Invalid or expired session' }, { status: 401 })
    }

    const user = session.user
    if (!user || user.status !== 'ACTIVE' || user.deletedAt !== null) {
      // Revoke session if user is suspended/deleted
      await revokeSessionByHash(hashedRefreshToken)
      cookieStore.delete('access_token')
      cookieStore.delete('refresh_token')
      return NextResponse.json({ success: false, error: 'User is suspended or deleted' }, { status: 401 })
    }

    // 2. Rotate Refresh Token (Issue a new plaintext refresh token and compute hash)
    const newPlaintextRefreshToken = generateRefreshToken()
    const newHashedRefreshToken = sha256Hash(newPlaintextRefreshToken)

    // Extend session expiry to 7 days from now
    const newExpiresAt = new Date()
    newExpiresAt.setDate(newExpiresAt.getDate() + 7)

    // 3. Update Session in DB
    await prisma.session.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: newHashedRefreshToken,
        expiresAt: newExpiresAt,
      },
    })

    // 4. Generate a new Access Token
    const rolesList = user.userRoles.map((ur) => ur.role.name)
    const newAccessToken = await signAccessToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      roles: rolesList,
    })

    // 5. Update cookies
    cookieStore.set('access_token', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60, // 15 mins
      path: '/',
    })

    cookieStore.set('refresh_token', newPlaintextRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    })

    return NextResponse.json({
      success: true,
      accessToken: newAccessToken,
    })
  } catch (err) {
    console.error('API token refresh error:', err)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

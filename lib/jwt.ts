import { SignJWT, jwtVerify } from 'jose'

const SECRET_KEY = process.env.JWT_SECRET || 'super-secret-jwt-key-change-me-in-production'
const ENCODED_SECRET = new TextEncoder().encode(SECRET_KEY)

export interface AccessTokenPayload {
  userId: string
  email: string
  name: string
  roles: string[]
}

/**
 * Signs a short-lived JWT access token containing user roles and details.
 * Expires in 15 minutes.
 */
export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(ENCODED_SECRET)
}

/**
 * Verifies a JWT access token. Returns decoded payload if valid, otherwise null.
 */
export async function verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, ENCODED_SECRET)
    return payload as unknown as AccessTokenPayload
  } catch {
    return null
  }
}

/**
 * Generates a high-entropy cryptographically secure refresh token.
 * Compatible with Edge Runtime and Browser environments.
 */
export function generateRefreshToken(): string {
  const bytes = new Uint8Array(40)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

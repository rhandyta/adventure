import { createHash } from 'crypto'

/**
 * Computes the SHA-256 hash of a string.
 * This is used for hashing high-entropy refresh tokens before database storage.
 */
export function sha256Hash(data: string): string {
  return createHash('sha256').update(data).digest('hex')
}

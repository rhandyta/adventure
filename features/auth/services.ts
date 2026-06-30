import prisma from '@/lib/prisma'
import { RegisterInput } from './schemas'
import { argon2id } from 'hash-wasm'
import { randomBytes } from 'crypto'

/**
 * Interface representing a User along with their assigned Roles and Permissions.
 */
export interface UserWithRoles {
  id: string
  email: string
  passwordHash: string
  name: string
  phone: string
  status: string
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
  userRoles: {
    role: {
      id: string
      name: string
      rolePermissions: {
        permission: {
          id: string
          code: string
        }
      }[]
    }
  }[]
}

/**
 * Hashes a plaintext password using Argon2id.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  return await argon2id({
    password,
    salt: new Uint8Array(salt),
    iterations: 3,
    memorySize: 65536, // 64 MB (industry standard)
    parallelism: 4,
    hashLength: 32,
    outputType: 'encoded',
  })
}

/**
 * Verifies a plaintext password against an Argon2id encoded hash.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    const parts = hash.split('$')
    if (parts.length !== 6 || parts[1] !== 'argon2id') {
      return false
    }

    const params = parts[3].split(',')
    let memorySize = 65536
    let iterations = 3
    let parallelism = 4

    for (const param of params) {
      const [key, val] = param.split('=')
      if (key === 'm') memorySize = parseInt(val)
      if (key === 't') iterations = parseInt(val)
      if (key === 'p') parallelism = parseInt(val)
    }

    // Decode base64 salt (without padding)
    const saltBase64 = parts[4]
    const saltBuffer = Buffer.from(saltBase64, 'base64')

    const computedHash = await argon2id({
      password,
      salt: new Uint8Array(saltBuffer),
      iterations,
      memorySize,
      parallelism,
      hashLength: 32,
      outputType: 'encoded',
    })

    return computedHash === hash
  } catch (error) {
    console.error('Argon2id password verification failed:', error)
    return false
  }
}

/**
 * Fetches a user by email, including their roles and permissions.
 * Ignores soft-deleted users.
 */
export async function getUserByEmail(email: string): Promise<UserWithRoles | null> {
  return (await prisma.user.findFirst({
    where: {
      email,
      deletedAt: null,
    },
    include: {
      userRoles: {
        include: {
          role: {
            include: {
              rolePermissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      },
    },
  })) as UserWithRoles | null
}

/**
 * Fetches a user by ID, including their roles and permissions.
 * Ignores soft-deleted users.
 */
export async function getUserById(id: string): Promise<UserWithRoles | null> {
  return (await prisma.user.findFirst({
    where: {
      id,
      deletedAt: null,
    },
    include: {
      userRoles: {
        include: {
          role: {
            include: {
              rolePermissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      },
    },
  })) as UserWithRoles | null
}

/**
 * Inserts a new Customer into the database.
 * Sets the default role to CUSTOMER.
 */
export async function createUser(data: RegisterInput) {
  const passwordHash = await hashPassword(data.password)

  return await prisma.$transaction(async (tx) => {
    // 1. Create the user record
    const user = await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        name: data.name,
        phone: data.phone,
        status: 'ACTIVE',
      },
    })

    // 2. Fetch the CUSTOMER role
    let customerRole = await tx.role.findFirst({
      where: { name: 'CUSTOMER' },
    })

    // Fallback: If seed hasn't run yet, create it on demand
    if (!customerRole) {
      customerRole = await tx.role.create({
        data: {
          name: 'CUSTOMER',
          description: 'Default Customer Role',
        },
      })
    }

    // 3. Assign role
    await tx.userRole.create({
      data: {
        userId: user.id,
        roleId: customerRole.id,
      },
    })

    return user
  })
}

/**
 * Registers a new session in the database.
 */
export async function createSession(data: {
  userId: string
  refreshTokenHash: string
  userAgent?: string | null
  ipAddress?: string | null
  expiresAt: Date
}) {
  return await prisma.session.create({
    data: {
      userId: data.userId,
      refreshTokenHash: data.refreshTokenHash,
      userAgent: data.userAgent || null,
      ipAddress: data.ipAddress || null,
      expiresAt: data.expiresAt,
    },
  })
}

/**
 * Fetches an active session by its SHA-256 hash.
 */
export async function getSessionByHash(hash: string) {
  return await prisma.session.findFirst({
    where: {
      refreshTokenHash: hash,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: {
        include: {
          userRoles: {
            include: {
              role: true,
            },
          },
        },
      },
    },
  })
}

/**
 * Revokes a session in the database.
 */
export async function revokeSessionByHash(hash: string): Promise<void> {
  await prisma.session.updateMany({
    where: {
      refreshTokenHash: hash,
    },
    data: {
      revokedAt: new Date(),
    },
  })
}

/**
 * Replaces a user's roles in a single transaction.
 */
export async function updateUserRoles(userId: string, roleIds: string[]): Promise<void> {
  await prisma.$transaction([
    prisma.userRole.deleteMany({
      where: { userId },
    }),
    prisma.userRole.createMany({
      data: roleIds.map((roleId) => ({
        userId,
        roleId,
      })),
    }),
  ])
}

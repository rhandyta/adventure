import { z } from 'zod'

/**
 * Schema for user login inputs.
 */
export const LoginSchema = z.object({
  email: z.string().email({ message: 'Alamat email tidak valid' }).trim(),
  password: z.string().min(8, { message: 'Kata sandi minimal harus 8 karakter' }),
})

export type LoginInput = z.infer<typeof LoginSchema>

/**
 * Schema for user registration inputs (Customers).
 */
export const RegisterSchema = z.object({
  email: z.string().email({ message: 'Alamat email tidak valid' }).trim(),
  password: z
    .string()
    .min(8, { message: 'Kata sandi minimal harus 8 karakter' })
    .regex(/[a-zA-Z]/, { message: 'Kata sandi harus mengandung minimal satu huruf' })
    .regex(/[0-9]/, { message: 'Kata sandi harus mengandung minimal satu angka' }),
  name: z.string().min(2, { message: 'Nama lengkap minimal 2 karakter' }).trim(),
  phone: z
    .string()
    .regex(/^(?:\+62|62|0)8[1-9][0-9]{7,10}$/, {
      message: 'Format nomor telepon Indonesia tidak valid (misal: 081234567890)',
    })
    .trim(),
})

export type RegisterInput = z.infer<typeof RegisterSchema>

/**
 * Schema for role assignment updating (Admins).
 */
export const UpdateUserRolesSchema = z.object({
  userId: z.string().uuid({ message: 'ID pengguna tidak valid' }),
  roleNames: z.array(z.string()).min(1, { message: 'Pilih minimal satu role' }),
})

export type UpdateUserRolesInput = z.infer<typeof UpdateUserRolesSchema>

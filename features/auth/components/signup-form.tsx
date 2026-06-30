'use client'

import { useActionState } from 'react'
import { signUpAction } from '../actions'
import Link from 'next/link'
import { Eye, EyeOff, Loader2, Lock, Mail, Phone, User } from 'lucide-react'
import { useState } from 'react'

export function SignUpForm() {
  const [state, formAction, isPending] = useActionState(signUpAction, { success: false })
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="w-full max-w-md p-8 rounded-2xl bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border border-zinc-200/50 dark:border-zinc-800/50 shadow-2xl">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Daftar Akun Baru
        </h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Buat akun Customer untuk memesan perjalanan Open Trip
        </p>
      </div>

      {state.success && (
        <div className="p-4 mb-6 text-sm text-emerald-800 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-200/30">
          {state.message || 'Registrasi berhasil! Silakan masuk.'}
          <div className="mt-3">
            <Link
              href="/auth/signin"
              className="inline-flex items-center justify-center py-2 px-4 rounded-lg bg-emerald-600 text-white font-medium text-xs hover:bg-emerald-700 transition-all shadow-md"
            >
              Masuk Sekarang
            </Link>
          </div>
        </div>
      )}

      {state.error && (
        <div className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-red-950/30 dark:text-red-400 border border-red-200/30">
          {state.error}
        </div>
      )}

      {!state.success && (
        <form action={formAction} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Nama Lengkap
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <User className="h-5 w-5" />
              </span>
              <input
                type="text"
                name="name"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white/50 dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all text-sm"
                placeholder="John Doe"
              />
            </div>
            {state.errors?.name && (
              <p className="mt-1 text-xs text-red-600">{state.errors.name[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Email
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Mail className="h-5 w-5" />
              </span>
              <input
                type="email"
                name="email"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white/50 dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all text-sm"
                placeholder="nama@email.com"
              />
            </div>
            {state.errors?.email && (
              <p className="mt-1 text-xs text-red-600">{state.errors.email[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Nomor Telepon
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Phone className="h-5 w-5" />
              </span>
              <input
                type="tel"
                name="phone"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white/50 dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all text-sm"
                placeholder="081234567890"
              />
            </div>
            {state.errors?.phone && (
              <p className="mt-1 text-xs text-red-600">{state.errors.phone[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Lock className="h-5 w-5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                required
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white/50 dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all text-sm"
                placeholder="Min. 8 karakter, mengandung huruf & angka"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-400 hover:text-zinc-600"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            {state.errors?.password && (
              <p className="mt-1 text-xs text-red-600">{state.errors.password[0]}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full mt-4 py-3 px-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-all shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {isPending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Mendaftarkan...
              </>
            ) : (
              'Daftar Akun'
            )}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
        Sudah memiliki akun?{' '}
        <Link
          href="/auth/signin"
          className="font-semibold text-emerald-600 hover:underline hover:text-emerald-500"
        >
          Masuk
        </Link>
      </p>
    </div>
  )
}

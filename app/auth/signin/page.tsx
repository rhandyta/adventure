import { SignInForm } from '@/features/auth/components/signin-form'

export const metadata = {
  title: 'Masuk | Open Trip Management System',
  description: 'Masuk ke panel Open Trip Management System Anda.',
}

export default function SignInPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-zinc-50 via-zinc-100 to-zinc-200 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-800 relative overflow-hidden">
      {/* Background visual circles */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl -z-10 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-emerald-600/10 blur-3xl -z-10 animate-pulse" />

      <SignInForm />
    </main>
  )
}

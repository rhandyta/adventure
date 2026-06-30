import { cookies } from 'next/headers'
import { verifyAccessToken } from '@/lib/jwt'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  Users,
  Compass,
  CreditCard,
  LogOut,
  LayoutDashboard,
  Truck,
  Wallet,
  FileBarChart,
  HeartHandshake,
} from 'lucide-react'
import { signOutAction } from '@/features/auth/actions'

interface DashboardLayoutProps {
  children: React.ReactNode
}

/**
 * Shared Back-Office Layout featuring responsive Sidebar and Header.
 * Verifies active session and populates user info.
 */
export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('access_token')?.value

  if (!accessToken) {
    redirect('/auth/signin')
  }

  const user = await verifyAccessToken(accessToken)
  if (!user) {
    redirect('/auth/signin')
  }

  const isSuperAdmin = user.roles.includes('SUPER_ADMIN')
  const isAdminOps = user.roles.includes('ADMIN_OPERASIONAL')
  const isTourLeader = user.roles.includes('TOUR_LEADER')

  const menuItems = [
    {
      name: 'Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
      show: isSuperAdmin || isAdminOps || isTourLeader,
    },
    {
      name: 'Kelola Trips',
      href: '/dashboard/trips',
      icon: Compass,
      show: isSuperAdmin || isAdminOps,
    },
    {
      name: 'Pesanan',
      href: '/dashboard/bookings',
      icon: CreditCard,
      show: isSuperAdmin || isAdminOps,
    },
    {
      name: 'Verifikasi Pembayaran',
      href: '/dashboard/payments',
      icon: Wallet,
      show: isSuperAdmin || isAdminOps,
    },
    {
      name: 'Kelola Vendor',
      href: '/dashboard/vendors',
      icon: Truck,
      show: isSuperAdmin || isAdminOps,
    },
    {
      name: 'Pengeluaran TL',
      href: '/dashboard/expenses',
      icon: Wallet,
      show: isSuperAdmin || isAdminOps || isTourLeader,
    },
    {
      name: 'Laporan Keuangan',
      href: '/dashboard/reports',
      icon: FileBarChart,
      show: isSuperAdmin || isAdminOps,
    },
    {
      name: 'Customer CRM',
      href: '/dashboard/crm',
      icon: HeartHandshake,
      show: isSuperAdmin || isAdminOps,
    },
    {
      name: 'Manajemen Staff',
      href: '/dashboard/users',
      icon: Users,
      show: isSuperAdmin,
    },
  ]

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Left Sidebar */}
      <aside className="w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-zinc-200 dark:border-zinc-800">
          <Link href="/dashboard" className="text-xl font-bold text-emerald-600 dark:text-emerald-500 tracking-wider">
            ADVENTURE
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems
            .filter((item) => item.show)
            .map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-emerald-600 dark:hover:text-emerald-500 transition-all"
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            ))}
        </nav>

        {/* User Info & Log Out */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="mb-4">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-xs text-zinc-500 truncate">{user.email}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {user.roles.map((role) => (
                <span
                  key={role}
                  className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/20 dark:hover:text-red-400 transition-all"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content zone */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between px-8">
          <h1 className="text-lg font-semibold tracking-tight text-zinc-500">
            Open Trip Management System
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-xs text-zinc-400">
              Pemberitahuan aktif via WhatsApp/Email disiapkan
            </span>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}

import prisma from '@/lib/prisma'
import { RoleUpdateForm } from '@/features/auth/components/role-update-form'
import { cookies } from 'next/headers'
import { verifyAccessToken } from '@/lib/jwt'
import { redirect } from 'next/navigation'

export const metadata = {
  title: 'Manajemen Staff & Role | Dashboard',
  description: 'Kelola peran pengguna dan staff otorisasi.',
}

/**
 * Server Component: User and Role Management panel.
 * Only accessible to users with the SUPER_ADMIN role.
 */
export default async function UsersAdminPage() {
  // 1. Verify Super Admin authorization server-side
  const cookieStore = await cookies()
  const accessToken = cookieStore.get('access_token')?.value

  if (!accessToken) {
    redirect('/auth/signin')
  }

  const userSession = await verifyAccessToken(accessToken)
  if (!userSession || !userSession.roles.includes('SUPER_ADMIN')) {
    redirect('/')
  }

  // 2. Fetch data
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
    },
    include: {
      userRoles: {
        include: {
          role: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  const roles = await prisma.role.findMany({
    orderBy: {
      name: 'asc',
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight">Manajemen Staff & Otorisasi</h2>
        <p className="text-sm text-zinc-500">
          Ubah role staff atau tambahkan level akses pada pengguna terdaftar.
        </p>
      </div>

      <div className="overflow-hidden bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
                <th className="p-4 font-semibold text-zinc-600 dark:text-zinc-400">Nama / Kontak</th>
                <th className="p-4 font-semibold text-zinc-600 dark:text-zinc-400">Email</th>
                <th className="p-4 font-semibold text-zinc-600 dark:text-zinc-400">Status</th>
                <th className="p-4 font-semibold text-zinc-600 dark:text-zinc-400">Role Terdaftar</th>
                <th className="p-4 font-semibold text-zinc-600 dark:text-zinc-400 w-80">Aksi Pembaruan Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {users.map((user) => {
                const activeRoleNames = user.userRoles.map((ur) => ur.role.name)

                return (
                  <tr key={user.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/50 transition-colors">
                    <td className="p-4">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-50">{user.name}</div>
                      <div className="text-xs text-zinc-500">{user.phone}</div>
                    </td>
                    <td className="p-4 text-zinc-600 dark:text-zinc-400 font-mono text-xs">{user.email}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                          user.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800'
                            : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800'
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {activeRoleNames.map((roleName) => (
                          <span
                            key={roleName}
                            className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-bold"
                          >
                            {roleName}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-4">
                      <RoleUpdateForm
                        userId={user.id}
                        userRoles={activeRoleNames}
                        allRoles={roles}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

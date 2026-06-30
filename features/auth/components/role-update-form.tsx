'use client'

import { useState, useTransition } from 'react'
import { updateUserRolesAction } from '../actions'
import { Loader2, Check } from 'lucide-react'

interface RoleUpdateFormProps {
  userId: string
  userRoles: string[]
  allRoles: { id: string; name: string; description: string | null }[]
}

export function RoleUpdateForm({ userId, userRoles, allRoles }: RoleUpdateFormProps) {
  const [selectedRoles, setSelectedRoles] = useState<string[]>(userRoles)
  const [isPending, startTransition] = useTransition()
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleCheckboxChange = (roleName: string, checked: boolean) => {
    if (checked) {
      setSelectedRoles((prev) => [...prev, roleName])
    } else {
      setSelectedRoles((prev) => prev.filter((r) => r !== roleName))
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    startTransition(async () => {
      const res = await updateUserRolesAction(userId, selectedRoles)
      if (res.success) {
        setMessage({ type: 'success', text: res.message || 'Role berhasil diperbarui!' })
        // Clear message after 3 seconds
        setTimeout(() => setMessage(null), 3000)
      } else {
        setMessage({ type: 'error', text: res.error || 'Gagal mengubah role.' })
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50">
      <div className="flex flex-wrap gap-3">
        {allRoles.map((role) => {
          const isChecked = selectedRoles.includes(role.name)
          return (
            <label
              key={role.id}
              className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold select-none"
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={(e) => handleCheckboxChange(role.name, e.target.checked)}
                className="rounded border-zinc-300 dark:border-zinc-700 text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
              />
              <span className={isChecked ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-500'}>
                {role.name}
              </span>
            </label>
          )
        })}
      </div>

      <div className="flex items-center justify-between mt-2 pt-2 border-t border-zinc-200/50 dark:border-zinc-800/50">
        <div className="text-[10px]">
          {message && (
            <span className={message.type === 'success' ? 'text-emerald-600 font-semibold' : 'text-red-500 font-semibold'}>
              {message.text}
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="py-1 px-3 flex items-center gap-1 rounded bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 font-bold text-[10px] transition-all disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Check className="h-3 w-3" />
          )}
          Simpan
        </button>
      </div>
    </form>
  )
}

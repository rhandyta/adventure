'use client'

import React, { useTransition } from 'react'
import { Trash, Loader2 } from 'lucide-react'
import { deleteTripAction } from '@/features/trips/actions'

interface DeleteTripButtonProps {
  tripId: string
}

export default function DeleteTripButton({ tripId }: DeleteTripButtonProps) {
  const [isPending, startTransition] = useTransition()

  const handleDelete = () => {
    if (!confirm('Apakah Anda yakin ingin menghapus trip ini? Data trip akan di-soft-delete.')) {
      return
    }

    startTransition(async () => {
      const res = await deleteTripAction(tripId)
      if (!res.success) {
        alert(res.error || 'Gagal menghapus trip.')
      }
    })
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex p-2 rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-500 hover:text-red-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      title="Hapus Trip"
    >
      {isPending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash className="h-3.5 w-3.5" />
      )}
    </button>
  )
}

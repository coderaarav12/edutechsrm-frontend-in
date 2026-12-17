"use client"

import { RefreshCw } from "lucide-react"
import { useAuth } from "@/lib/auth-context"

interface SyncButtonProps {
  subject: string
  onSync: () => void
  busy?: boolean
  disabled?: boolean
}

export function SyncButton({ subject, onSync, busy, disabled }: SyncButtonProps) {
  const { isManualRefresh } = useAuth()
  const syncing = busy || isManualRefresh
  const label = syncing ? "Syncing" : "Resync"
  const description = label + " " + subject
  return (
    <button type="button" className="sync-action" disabled={disabled || syncing}
      onClick={() => onSync()} aria-busy={syncing} aria-label={description} title={description}>
      <RefreshCw size={17} aria-hidden />
      <span>{label}</span>
    </button>
  )
}

"use client"

import { useEffect, useRef } from "react"
import { LogOut } from "lucide-react"

interface SignOutModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

export function SignOutModal({ isOpen, onClose, onConfirm }: SignOutModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !isOpen) return
    dialog.showModal()
    return () => dialog.close()
  }, [isOpen])

  return <dialog ref={ref} className="session-dialog" aria-labelledby="sign-out-title"
    onCancel={onClose} onClick={e=>{ if(e.target===ref.current) onClose() }}>
    <div className="session-copy">
      <p className="edition-label">Your account</p>
      <h2 id="sign-out-title">Sign <em>out?</em></h2>
      <p>This ends your session on this device. You can sign back in with your SRM account.</p>
      <div className="session-actions">
        <button onClick={onClose}>Stay signed in</button>
        <button onClick={onConfirm}><LogOut size={16}/>Sign Out</button>
      </div>
    </div>
  </dialog>
}

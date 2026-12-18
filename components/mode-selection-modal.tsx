"use client"

import { ThemeModeChoices } from "./theme-panel"
import { ArrowRight } from "lucide-react"
import { useEffect, useRef } from "react"

export function ModeSelectionModal({isOpen,onClose}:{isOpen:boolean;onClose:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current
    if(!isOpen || !dialog) return
    dialog.showModal()
    return ()=>dialog.close()
  },[isOpen])

  return <dialog className="session-dialog" ref={ref} onCancel={onClose} aria-labelledby="choose-mode"
    onClick={event=>{if(event.target===ref.current)onClose()}}>
    <div className="session-copy">
      <p className="edition-label">EdutechSRM</p>
      <h2 id="choose-mode">Your <em>theme.</em></h2>
      <p>Preview a look. You can change it anytime from the palette in the navbar.</p>
      <ThemeModeChoices includeCustom={false} />
      <div className="session-actions">
        <button data-action="primary" onClick={onClose}>Continue <ArrowRight size={18}/></button>
      </div>
    </div>
  </dialog>
}

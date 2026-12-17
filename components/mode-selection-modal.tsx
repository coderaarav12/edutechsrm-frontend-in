"use client"

import { useTheme } from "@/lib/theme-context"
import { MODES } from "./theme-options"
import { ArrowRight } from "lucide-react"
import { useEffect, useRef } from "react"

export function ModeSelectionModal({isOpen,onClose}:{isOpen:boolean;onClose:()=>void}) {
  const {theme,setMode}=useTheme()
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
      <div className="mode-samples">
        {MODES.filter(m=>m.id!=="custom").map(({id,label,icon:Icon})=>
          <button key={id} data-choice={id} aria-pressed={theme.mode===id} onClick={()=>setMode(id)}>
            <Icon size={19}/>{label}
          </button>
        )}
      </div>
      <div className="session-actions">
        <button onClick={onClose}>Continue <ArrowRight size={18}/></button>
      </div>
    </div>
  </dialog>
}

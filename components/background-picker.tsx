"use client"

import { Check } from "lucide-react"
import { PRESETS, useTheme } from "@/lib/theme-context"

export function BackgroundPicker() {
  const {theme,setPreset} = useTheme()
  return <fieldset className="background-picker">
    <legend>Background</legend>
    <div>
      {PRESETS.filter(p=>p.theme===(theme.mode==="poster"?"poster":"dark")).map(p=>{
        const active = theme.presetId===p.id && !theme.customImage
        return <button key={p.id} type="button" aria-pressed={active} onClick={()=>setPreset(p.id)}>
          <span style={{background:p.id==="default"?"var(--canvas)":p.css}}>
            {active && <Check size={17} aria-hidden/>}
          </span>
          {p.name}
        </button>
      })}
    </div>
  </fieldset>
}

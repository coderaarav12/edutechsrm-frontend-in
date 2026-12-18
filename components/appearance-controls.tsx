"use client"

import { ArrowUpRight, Check, Layers, RotateCcw } from "lucide-react"
import { useTheme, DEFAULT_APPEARANCE, type Appearance } from "@/lib/theme-context"

export function AppearanceControls({ visible = "all" }: { visible?: "all" | "cards" | "details" } = {}) {
  const { theme: { appearance }, setAppearance } = useTheme()

  function choices<K extends keyof Appearance>(key: K, label: string, options: [Appearance[K], string][]) {
    if (visible === "cards" && key !== "cards" || visible === "details" && key === "cards") return null
    return <fieldset>
      <legend>{label}</legend>
      <div>
        {options.map(([value,title])=>{
          const active=appearance[key]===value
          return <button type="button" key={value} aria-pressed={active} data-style-option={value}
            onClick={()=>setAppearance({...appearance,[key]:value})}>
            {active && <Check size={13} aria-hidden/>}{title}
          </button>
        })}
      </div>
    </fieldset>
  }

  return <section className="appearance-controls" aria-label="Interface style">
    <header>
      <h3>Cards &amp; buttons</h3>
      <button type="button" onClick={()=>setAppearance(DEFAULT_APPEARANCE)}><RotateCcw size={13}/> Reset style</button>
    </header>
    <div className="appearance-preview" aria-hidden="true">
      <Layers size={23}/>
      <div><strong>My courses</strong><small>Card preview</small></div>
      <span data-action="primary">Open <ArrowUpRight size={15}/></span>
    </div>
    {choices("cards","Card style",[["soft","Soft"],["outline","Outline"],["raised","Raised"]])}
    {choices("buttons","Button style",[["solid","Solid"],["tint","Tint"],["line","Outline"]])}
    {choices("shape","Corners",[["square","Sharp"],["round","Round"],["pill","Pill"]])}
    {choices("spacing","Spacing",[["compact","Compact"],["regular","Regular"],["roomy","Roomy"]])}
  </section>
}

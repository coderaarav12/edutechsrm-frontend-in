"use client"

import { createPortal } from "react-dom"
import { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Upload, Palette, Check, RotateCcw,  } from "lucide-react"
import { BackgroundPicker } from "./background-picker"
import { useTheme, type CustomColors } from "@/lib/theme-context"

interface ThemePanelProps {
  open: boolean
  onClose: () => void
}

import { AppearanceControls } from "./appearance-controls"
import { MODES } from "./theme-options"

const COLOR_SLOTS: { key: keyof CustomColors; label: string; desc: string }[] = [
  { key: "pageBg", label: "Background", desc: "Page background" },
  { key: "cardBg", label: "Card", desc: "Card & container" },
  { key: "textPrimary", label: "Text", desc: "Primary text" },
  { key: "accent", label: "Accent", desc: "Highlight color" },
]

export function ThemeButton() {
  const [open,setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  function close() {
    setOpen(false)
    trigger.current?.focus()
  }
  return <>
    <button type="button" ref={trigger} onClick={()=>setOpen(true)} aria-label="Choose theme" title="Choose theme" aria-haspopup="dialog" className="theme-trigger">
      <Palette size={17}/><span className="hidden sm:inline">Theme</span>
    </button>
    {open && createPortal(<ThemePanel open onClose={close}/>,document.body)}
  </>
}

export function ThemePanel({ open, onClose }: ThemePanelProps) {
  const { theme, setMode, setCustomImage, setCustomColors, resetTheme } = useTheme()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    setUploadError(null)
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image file")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image must be under 5MB")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomImage(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleColorChange = (key: keyof CustomColors, value: string) => {
    setCustomColors({ ...theme.customColors, [key]: value })
  }

  useEffect(()=>{
    if(!open) return
    const previous=document.body.style.overflow
    document.body.style.overflow="hidden"
    const escape=(e:KeyboardEvent)=>{
      if(e.key==="Escape") onClose()
      if(e.key!=="Tab") return
      const controls=document.querySelectorAll<HTMLElement>('[aria-label="Themes"][role=dialog] :is(button,input):not(:disabled):not(.hidden)')
      const first=controls[0],last=controls[controls.length-1]
      if(e.shiftKey && document.activeElement===first){e.preventDefault();last?.focus()}
      if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus()}
    }
    document.addEventListener("keydown",escape)
    return ()=>{document.removeEventListener("keydown",escape);document.body.style.overflow=previous}
  },[open,onClose])

  const isUsingPreset = theme.mode !== "custom" && !theme.customImage
  const isPoster = theme.mode === "poster"

  return (
    <AnimatePresence>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Themes" className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`absolute inset-0 backdrop-blur-sm ${isPoster ? "bg-black/50" : "bg-black/50"}`}
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
            className="edition-panel flex flex-col max-h-[92dvh] relative w-full max-w-lg rounded-2xl border overflow-hidden"
            style={
              isPoster
                ? {
                    background: "#ffffff",
                    border: "2.5px solid #111111",
                    boxShadow: "6px 6px 0px #111111",
                    color: "#111111",
                  }
                : {
                    background: "var(--elevated-bg, rgba(24,24,27,0.98))",
                    borderColor: "var(--border-medium, rgba(255,255,255,0.08))",
                    boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
                  }
            }
          >
            <div className="shrink-0 flex items-center justify-between px-5 py-4"
              style={{ borderBottom: isPoster ? "2px solid #111111" : "1px solid var(--border-color, rgba(255,255,255,0.05))" }}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={
                    isPoster
                      ? { background: "#f7f5f0", border: "2px solid #111111", boxShadow: "2px 2px 0px #111111" }
                      : { background: "var(--accent-bg, rgba(52,211,153,0.1))", border: "1px solid var(--accent-border, rgba(52,211,153,0.15))" }
                  }>
                  <Palette className="w-4 h-4" style={{ color: isPoster ? "#111111" : "var(--accent-theme, #34d399)" }} />
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: isPoster ? "#111111" : "var(--text-primary)" }}>Themes</p>
                  <p className="text-[10px]" style={{ color: isPoster ? "#666666" : "var(--text-subtle)" }}>Customize your look</p>
                </div>
              </div>
              <button autoFocus aria-label="Close themes" onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                style={
                  isPoster
                    ? { color: "#111111", background: "#f7f5f0", border: "1.5px solid #111111" }
                    : { color: "var(--text-subtle)" }
                }>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="min-h-0 overflow-y-auto">
              {/* Mode selector */}
              <div className="px-5 pt-5 pb-3">
                <p className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: isPoster ? "#111111" : "var(--text-subtle)" }}>Mode</p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {MODES.map((m) => {
                    const active = theme.mode === m.id
                    const Icon = m.icon
                    return (
                      <button
                        key={m.id}
                        data-choice={m.id} aria-pressed={active} onClick={() => setMode(m.id)}
                        className="flex flex-col items-center gap-1 rounded-xl py-2.5 px-2 transition-all cursor-pointer"
                        style={
                          isPoster
                            ? {
                                background: active ? "#111111" : "#f7f5f0",
                                border: "2px solid #111111",
                                boxShadow: active ? "2px 2px 0px #111111" : "none",
                              }
                            : {
                                background: active ? "var(--accent-bg, rgba(52,211,153,0.1))" : "var(--element-bg, rgba(255,255,255,0.03))",
                                border: active ? "1px solid var(--accent-border, rgba(52,211,153,0.2))" : "1px solid var(--border-color, rgba(255,255,255,0.05))",
                              }
                        }
                      >
                        <Icon className="w-4 h-4" style={{ color: isPoster ? (active ? "#ffffff" : "#111111") : (active ? "var(--accent-theme, #34d399)" : "var(--text-subtle)") }} />
                        <span className="text-[12px] font-bold" style={{ color: isPoster ? (active ? "#ffffff" : "#111111") : (active ? "var(--accent-theme, #34d399)" : "var(--text-muted)") }}>{m.label}</span>
                        <span className="text-[10px] truncate" style={{ color: isPoster ? (active ? "#ffffff" : "#555555") : "var(--text-subtle)" }}>{m.desc}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="px-5 py-3"><AppearanceControls/></div>
              {(theme.mode === "dark" || theme.mode === "poster" || theme.mode === "black") && (
                  <div className="px-5 pb-3"><BackgroundPicker/></div>
              )}

              {/* Custom mode color pickers */}
              {theme.mode === "custom" && (
                <div className="px-5 pb-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: "var(--text-subtle)" }}>Custom Colors</p>
                  <div className="space-y-3">
                    {COLOR_SLOTS.map((slot) => (
                      <div key={slot.key} className="flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: "var(--element-bg, rgba(255,255,255,0.03))", border: "1px solid var(--border-color, rgba(255,255,255,0.05))" }}>
                        <div className="relative shrink-0">
                          <input
                            type="color"
                            value={theme.customColors[slot.key]}
                            onChange={(e) => handleColorChange(slot.key, e.target.value)}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          <div className="w-9 h-9 rounded-lg border-2" style={{ background: theme.customColors[slot.key], borderColor: "var(--border-medium, rgba(255,255,255,0.1))" }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold" style={{ color: "var(--text-primary)" }}>{slot.label}</p>
                          <p className="text-[9px]" style={{ color: "var(--text-subtle)" }}>{slot.desc}</p>
                        </div>
                        <span className="text-[10px] font-mono font-medium" style={{ color: "var(--text-subtle)" }}>{theme.customColors[slot.key]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Custom Upload (always available) */}
              <div className="px-5 pb-5">
                <p className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: "var(--text-subtle)" }}>Upload Background</p>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="upload-background"
                  style={{ borderColor: "var(--border-medium, rgba(255,255,255,0.08))", background: "color-mix(in srgb, var(--element-bg, rgba(255,255,255,0.02)), transparent 50%)" }}
                >
                  <Upload className="w-5 h-5" style={{ color: "var(--text-subtle)" }} />
                  <div className="text-left">
                    <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Upload an image</p>
                    <p className="text-[10px]" style={{ color: "var(--text-faint)" }}>JPG, PNG, WebP &middot; Max 5MB</p>
                  </div>
                </button>
                {uploadError && <p className="mt-2 text-[11px] font-medium" style={{ color: "#f87171" }}>{uploadError}</p>}
                {theme.customImage && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl px-4 py-3" style={{ background: "var(--element-bg, rgba(255,255,255,0.03))", border: "1px solid var(--border-color, rgba(255,255,255,0.05))" }}>
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                      <img src={theme.customImage} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: "var(--text-primary)" }}>Custom background</p>
                      <p className="text-[10px]" style={{ color: "var(--text-subtle)" }}>Tap to replace</p>
                    </div>
                    <button onClick={() => setCustomImage("")} className="text-[10px] font-bold transition-colors shrink-0" style={{ color: "#f87171" }}
                      onMouseEnter={(e) => e.currentTarget.style.color = "#fca5a5"}
                      onMouseLeave={(e) => e.currentTarget.style.color = "#f87171"}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 flex items-center justify-between" style={{ borderTop: "1px solid var(--border-color, rgba(255,255,255,0.05))" }}>
              <p className="text-[10px]" style={{ color: "var(--text-faint)" }}>Saved automatically</p>
              <button onClick={() => { resetTheme(); onClose() }} className="flex items-center gap-1.5 text-[10px] font-bold transition-colors" style={{ color: "var(--text-subtle)" }}
                onMouseEnter={(e) => e.currentTarget.style.color = "var(--text-primary)"}
                onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-subtle)"}>
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

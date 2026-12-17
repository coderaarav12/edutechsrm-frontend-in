import { Sun, Moon, Orbit, Trees, Flower2, Contrast, Sliders } from "lucide-react"
import type { ThemeMode } from "@/lib/theme-context"

export const MODES: {id: ThemeMode; label: string; desc: string; icon: typeof Moon; badge?: string}[] = [
  {id:"poster", label:"Light", desc:"Paper", icon:Sun},
  {id:"dark", label:"Dark", desc:"Graphite", icon:Moon},
  {id:"midnight", label:"Midnight", desc:"Indigo", icon:Orbit},
  {id:"forest", label:"Forest", desc:"Mint", icon:Trees},
  {id:"bloom", label:"Bloom", desc:"Rose", icon:Flower2},
  {id:"black", label:"Black", desc:"OLED", icon:Contrast},
  {id:"custom", label:"Custom", desc:"Studio", icon:Sliders},
]

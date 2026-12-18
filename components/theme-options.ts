import { Sun, Moon, Orbit, Trees, Flower2, Contrast, Sliders } from "lucide-react"
import type { ThemeMode } from "@/lib/theme-context"

export const MODES: {id: ThemeMode; label: string; desc: string; icon: typeof Moon; badge?: string}[] = [
  {id:"poster", label:"Light", desc:"Mist", icon:Sun},
  {id:"dark", label:"Dark", desc:"Graphite", icon:Moon},
  {id:"midnight", label:"Lagoon", desc:"Blue / amber", icon:Orbit},
  {id:"forest", label:"Ember", desc:"Copper / ice", icon:Trees},
  {id:"bloom", label:"Orchid", desc:"Violet / gold", icon:Flower2},
  {id:"marigold", label:"Marigold", desc:"Navy / gold", icon:Sun},
  {id:"terracotta", label:"Terracotta", desc:"Clay / sand", icon:Orbit},
  {id:"glacier", label:"Glacier", desc:"Ice / periwinkle", icon:Contrast},
  {id:"denim", label:"Denim", desc:"Blue / pearl", icon:Moon},
  {id:"cinnamon", label:"Cinnamon", desc:"Spice / rosewood", icon:Trees},
  {id:"moonstone", label:"Moonstone", desc:"Lilac / sky", icon:Flower2},
  {id:"black", label:"Black", desc:"OLED", icon:Contrast},
  {id:"custom", label:"Custom", desc:"Studio", icon:Sliders},
]

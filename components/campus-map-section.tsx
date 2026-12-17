"use client"

import { CampusStreetMap } from "./campus-street-map"
import { PageTitle } from "./page-title"
import { useState, useEffect, useMemo, useRef, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search,
  X,
  MapPin,
  Navigation,
  Compass,
  Layers,
  Locate,
  Share2,
  ChevronDown,
  ExternalLink,
  Flame,
} from "lucide-react"
import { useIsPosterTheme } from "@/lib/theme-context"
import {
  BUILDINGS,
  CATEGORY_META,
  CATEGORY_ORDER,
  haversineDistance,
  formatDistance,
  getDirectionsUrl,
} from "@/lib/campus-data"
import type { Building, BuildingCategory } from "@/lib/campus-data"

type CategoryFilter = BuildingCategory | "all"

const FILTERS: { id: CategoryFilter; label: string }[] = [
  { id: "all", label: "All Landmarks" },
  ...CATEGORY_ORDER.map((c) => ({ id: c as CategoryFilter, label: CATEGORY_META[c].label })),
]

const KEY_CAMPUS_HOTSPOTS = [
  { id: 1, name: "UB Block", icon: "🏛️", lat: 12.8233083, lng: 80.0424496 },
  { id: 2, name: "Tech Park", icon: "💻", lat: 12.824648, lng: 80.04533 },
  { id: 172, name: "NRI Hostel", icon: "🏢", lat: 12.823998, lng: 80.041896 },
  { id: 43, name: "Java Green", icon: "🍜", lat: 12.823636, lng: 80.044062 },
  { id: 14, name: "Library", icon: "📚", lat: 12.823285, lng: 80.042586 },
  { id: 13, name: "Auditorium", icon: "🎭", lat: 12.824652, lng: 80.046601 },
  { id: 35, name: "Main Gate", icon: "🚉", lat: 12.822000, lng: 80.038500 },
]

export function CampusMapSection({
  standalone = false,
  initialQuery = "",
  initialCategory = "all",
  initialBuildingId = null,
}: {
  standalone?: boolean
  initialQuery?: string
  initialCategory?: CategoryFilter
  initialBuildingId?: number | null
}) {
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [category, setCategory] = useState<CategoryFilter>(initialCategory)
  const [selectedId, setSelectedId] = useState<number | null>(initialBuildingId)
  const [mapType, setMapType] = useState<"roadmap" | "satellite">("roadmap")
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null)
  const [posLoading, setPosLoading] = useState(false)
  const [sortNearest, setSortNearest] = useState(false)
  const [mapNotice, setMapNotice] = useState("")
  // Collapsed by default as requested
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({})
  const mapSectionRef = useRef<HTMLDivElement>(null)
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const searchContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (initialQuery) return
    try {
      const pendingQuery = sessionStorage.getItem("edutechsrm_pending_campus_search")
      const pendingBuildingId = sessionStorage.getItem("edutechsrm_pending_campus_building_id")
      if (pendingQuery) {
        sessionStorage.removeItem("edutechsrm_pending_campus_search")
        setSearchQuery(pendingQuery)
      }
      if (pendingBuildingId) {
        const parsedId = Number(pendingBuildingId)
        sessionStorage.removeItem("edutechsrm_pending_campus_building_id")
        if (Number.isFinite(parsedId)) setSelectedId(parsedId)
      }
      if (pendingQuery && !pendingBuildingId) setIsSearchFocused(true)
    } catch {}
  }, [initialQuery])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Theme detection
  const isPosterTheme = useIsPosterTheme()
  const [isPosterLocal, setIsPosterLocal] = useState(false)
  useEffect(() => {
    const check = () => {
      if (typeof document !== "undefined") {
        const m =
          document.documentElement.getAttribute("data-landing-mode") ||
          document.documentElement.getAttribute("data-theme") ||
          localStorage.getItem("edutechsrm-landing-mode") ||
          localStorage.getItem("edutechsrm_landing_mode")
        setIsPosterLocal(m === "poster")
      }
    }
    check()
    window.addEventListener("landing-mode-change", check)
    window.addEventListener("storage", check)
    window.addEventListener("edutechsrm_theme_event", check)
    return () => {
      window.removeEventListener("landing-mode-change", check)
      window.removeEventListener("storage", check)
      window.removeEventListener("edutechsrm_theme_event", check)
    }
  }, [])
  const isPoster = isPosterTheme || isPosterLocal

  // Geolocation
  const requestLocation = useCallback(() => {
    setMapNotice("")
    if (!navigator.geolocation) return setMapNotice("Location is unavailable. Search for a building instead.")
    setPosLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setSortNearest(true)
        setPosLoading(false)
      },
      () => {
        setMapNotice("Location unavailable. You can still search by name.")
        setPosLoading(false)
      },
      { timeout: 8000, enableHighAccuracy: true }
    )
  }, [])

  // Filtered & sorted buildings
  const filteredBuildings = useMemo(() => {
    let list = BUILDINGS.filter((b) => {
      const matchCat = category === "all" || b.category === category
      const q = searchQuery.toLowerCase().trim()
      const matchSearch =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.shortDesc.toLowerCase().includes(q) ||
        b.longDesc.toLowerCase().includes(q)
      return matchCat && matchSearch
    })

    if (sortNearest && userPos) {
      list = [...list].sort((a, b) => {
        const distA = haversineDistance(userPos.lat, userPos.lng, a.lat, a.lng)
        const distB = haversineDistance(userPos.lat, userPos.lng, b.lat, b.lng)
        return distA - distB
      })
    }

    return list
  }, [category, searchQuery, sortNearest, userPos])

  // Selected building object
  const selectedBuilding = useMemo(
    () => (selectedId ? BUILDINGS.find((b) => b.id === selectedId) || null : null),
    [selectedId]
  )

  // Center coordinate for Google Maps embed
  const mapCenter = useMemo(() => {
    if (selectedBuilding) {
      return { lat: selectedBuilding.lat, lng: selectedBuilding.lng }
    }
    return { lat: 12.823636, lng: 80.044062 } // SRM Campus Central
  }, [selectedBuilding])

  // Share building handler
  const handleShare = async () => {
    const url = new URL("/explore", window.location.origin)
    if (selectedId) url.searchParams.set("b", String(selectedId))
    try {
      await navigator.clipboard.writeText(url.href)
      setMapNotice(selectedId ? "Place link copied" : "Map link copied")
    } catch {
      setMapNotice("Unable to copy the link. Check clipboard permissions.")
    }
  }

  // Toggle category accordion
  const toggleCategory = (cat: string) => {
    setOpenCategories((prev) => ({ ...prev, [cat]: !prev[cat] }))
  }

  // Grouped buildings for directory list
  const groupedBuildings = useMemo(() => {
    if (category !== "all") {
      return [{ key: category, label: CATEGORY_META[category]?.label || "Landmarks", items: filteredBuildings }]
    }
    return CATEGORY_ORDER.map((cat) => ({
      key: cat,
      label: CATEGORY_META[cat]?.label || cat,
      items: filteredBuildings.filter((b) => b.category === cat),
    })).filter((g) => g.items.length > 0)
  }, [category, filteredBuildings])

  // Autocomplete search suggestions for instant floating dropdown
  const searchSuggestions = filteredBuildings.slice(0, 8)

  const handleSelectSuggestion = (b: (typeof BUILDINGS)[0]) => {
    setSelectedId(b.id)
    setIsSearchFocused(false)
    setOpenCategories((prev) => ({ ...prev, [b.category]: true }))
    setMapNotice("")
    if (window.matchMedia("(max-width: 959px)").matches) {
      mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  const handleSelectBuilding = (id: number) => {
    setSelectedId(id)
    setIsSearchFocused(false)
    setMapNotice("")
    if (window.matchMedia("(max-width: 959px)").matches) {
      mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  return (
    <div className={`radar-shell w-full min-h-screen transition-colors duration-300 ${isPoster ? "bg-[#f4efe6] text-[#111111]" : "bg-[#070a0e] text-zinc-100"}`}>
      
      {/* Dynamic Global Theme Overrides */}
      <style>{`
        [data-landing-mode="poster"] .radar-shell {
          background-color: #f4efe6 !important;
          color: #111111 !important;
        }
        [data-landing-mode="poster"] .radar-search-input {
          background: #ffffff !important;
          border: 2px solid #111111 !important;
          color: #111111 !important;
          box-shadow: 3px 3px 0px #111111 !important;
        }
        [data-landing-mode="poster"] .radar-search-input::placeholder {
          color: #666666 !important;
        }
        [data-landing-mode="poster"] .radar-pill {
          background: #ffffff !important;
          border: 1.5px solid #111111 !important;
          color: #111111 !important;
          box-shadow: 2px 2px 0px #111111 !important;
        }
        [data-landing-mode="poster"] .radar-pill.is-active {
          background: #111111 !important;
          color: #ffffff !important;
          box-shadow: 3px 3px 0px #111111 !important;
        }
        [data-landing-mode="poster"] .radar-card {
          background: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 4px 4px 0px #111111 !important;
          color: #111111 !important;
        }
        [data-landing-mode="poster"] .radar-card-selected {
          background: #ffffff !important;
          border: 2.5px solid #111111 !important;
          box-shadow: 6px 6px 0px #111111 !important;
        }
        [data-landing-mode="poster"] .radar-cockpit-box {
          background: #ffffff !important;
          border: 2.5px solid #111111 !important;
          box-shadow: 8px 8px 0px #111111 !important;
        }
        [data-landing-mode="poster"] .radar-btn-primary {
          background: #111111 !important;
          color: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 3px 3px 0px #111111 !important;
        }
        [data-landing-mode="poster"] .radar-btn-secondary {
          background: #ffffff !important;
          color: #111111 !important;
          border: 1.5px solid #111111 !important;
          box-shadow: 2px 2px 0px #111111 !important;
        }
        [data-landing-mode="poster"] .radar-hotspot-chip {
          background: #ffffff !important;
          border: 1.5px solid #111111 !important;
          color: #111111 !important;
          box-shadow: 2px 2px 0px #111111 !important;
        }
        [data-landing-mode="poster"] .radar-hotspot-chip.is-active {
          background: #111111 !important;
          color: #ffffff !important;
        }
        [data-landing-mode="poster"] .radar-hotspot-chip.is-active span {
          color: #ffffff !important;
        }
      `}</style>

      <div className={standalone ? "mx-auto max-w-7xl px-4 pt-24 pb-20 sm:px-6 lg:px-8" : "min-h-full pt-[3.75rem] pb-20 px-3 sm:px-4 lg:px-8 lg:pb-8 w-full max-w-7xl mx-auto"}>
        
        <div className="map-title">
          <PageTitle page="map" label="SRMIST · Kattankulathur">Campus <em>map</em></PageTitle>
          <div className="map-actions">
            <button onClick={handleShare}><Share2 size={16} /> Copy link</button>
            <button onClick={requestLocation} disabled={posLoading}>
              <Locate size={16} /> {posLoading ? "Locating…" : userPos ? "Location on" : "Use location"}
            </button>
          </div>
        </div>
        {mapNotice && <p className="map-notice" role="status">{mapNotice}</p>}
        <div className="map-layout">
        <div className="map-search">
          <div ref={searchContainerRef} className="relative z-30">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 z-10" style={{ color: isPoster ? "#111111" : "#71717a" }} />
            <input
              type="text"
              aria-label="Search campus" placeholder="Find a block, lab or café"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onKeyDown={e => {
                if (e.key === "Escape") setIsSearchFocused(false)
                if (e.key === "Enter" && searchQuery.trim() && searchSuggestions[0]) handleSelectSuggestion(searchSuggestions[0])
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setIsSearchFocused(true)
              }}
              className="radar-search-input w-full rounded-2xl py-3.5 pl-11 pr-10 text-sm font-sans font-medium transition-all focus:outline-none"
              style={{
                background: isPoster ? "#ffffff" : "rgba(255,255,255,0.04)",
                border: isPoster ? "2px solid #111111" : "1px solid rgba(255,255,255,0.1)",
                color: isPoster ? "#111111" : "#ffffff",
                boxShadow: isPoster ? "3px 3px 0px #111111" : "none",
              }}
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("")
                  setIsSearchFocused(false)
                }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-200 z-10"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Instant Floating Autocomplete Dropdown */}
            <AnimatePresence>
              {isSearchFocused && searchQuery.trim().length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="edition-menu absolute left-0 right-0 top-full mt-2 z-50 rounded-2xl overflow-hidden shadow-2xl"
                  style={{
                    background: isPoster ? "#ffffff" : "#0d1117",
                    border: isPoster ? "2.5px solid #111111" : "1px solid rgba(255,255,255,0.14)",
                    boxShadow: isPoster ? "6px 6px 0px #111111" : "0 24px 48px rgba(0,0,0,0.6)",
                  }}
                >
                  <div className="px-3.5 py-2.5 border-b flex items-center justify-between"
                    style={{
                      background: isPoster ? "#faf7f2" : "rgba(255,255,255,0.03)",
                      borderColor: isPoster ? "#111111" : "rgba(255,255,255,0.08)",
                    }}
                  >
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: isPoster ? "#111111" : "#a1a1aa" }}
                    >
                      {searchSuggestions.length} Matching Places
                    </span>
                    <span className="font-mono text-[10px]" style={{ color: isPoster ? "#666666" : "#71717a" }}>
                      Tap to highlight on map
                    </span>
                  </div>

                  <div className="max-h-[300px] overflow-y-auto p-1.5 space-y-1">
                    {searchSuggestions.length === 0 ? (
                      <div className="py-6 text-center">
                        <p className="text-xs font-mono" style={{ color: isPoster ? "#666666" : "#71717a" }}>
                          No campus locations found for &ldquo;{searchQuery}&rdquo;
                        </p>
                      </div>
                    ) : (
                      searchSuggestions.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => handleSelectSuggestion(b)}
                          className="w-full text-left flex items-center justify-between p-2.5 rounded-xl transition-all"
                          style={{
                            background: "transparent",
                            color: isPoster ? "#111111" : "#ffffff",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = isPoster ? "#faf7f2" : "rgba(255,255,255,0.06)"
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "transparent"
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xl shrink-0">{b.icon}</span>
                            <div className="min-w-0">
                              <p className="font-display text-xs sm:text-sm font-bold truncate">
                                {b.name}
                              </p>
                              <p className="text-[11px] truncate mt-0.5 font-sans"
                                style={{ color: isPoster ? "#666666" : "#a1a1aa" }}
                              >
                                {b.shortDesc}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ml-2"
                            style={{
                              background: isPoster ? "#f4efe6" : "rgba(255,255,255,0.06)",
                              color: isPoster ? "#111111" : CATEGORY_META[b.category]?.color || "#34d399",
                              border: isPoster ? "1px solid #111111" : "none",
                            }}
                          >
                            {CATEGORY_META[b.category]?.label.split(" ")[0]}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <label className="place-filter">
            <Layers size={17} />
            <select aria-label="Filter places" value={category} onChange={event => {
              const next = event.target.value as CategoryFilter
              setCategory(next)
              document.querySelector(".place-index")?.scrollTo(0, 0)
              if (next !== "all") setOpenCategories(prev => ({ ...prev, [next]: true }))
            }}>
              {FILTERS.map(f => <option key={f.id} value={f.id}>{f.id === "all" ? "All categories" : f.label}</option>)}
            </select>
            <ChevronDown size={17} />
          </label>
        </div>

        <div ref={mapSectionRef} className="place-map">
          <div className="radar-cockpit-box relative overflow-hidden rounded-3xl"
            style={{
              background: isPoster ? "#ffffff" : "#0c1017",
              border: isPoster ? "2.5px solid #111111" : "1px solid rgba(255,255,255,0.12)",
              boxShadow: isPoster ? "8px 8px 0px #111111" : "0 20px 40px rgba(0,0,0,0.4)",
            }}
          >
            <div className="map-toolbar">
              <strong>{selectedBuilding?.name ?? "Kattankulathur"}</strong>
              <div>
                <button aria-pressed={mapType === "roadmap"} onClick={() => setMapType("roadmap")}>Map</button>
                <button aria-pressed={mapType === "satellite"} onClick={() => setMapType("satellite")}>Satellite</button>
              </div>
            </div>
            <div className="relative map-frame">
              {mapType==="roadmap" ? <CampusStreetMap center={mapCenter} label={selectedBuilding?.name ?? "SRMIST"}/> : <>
              <iframe
                key={`${mapCenter.lat}-${mapCenter.lng}-${mapType}`}
                title="SRMIST Kattankulathur campus map"
                src={`https://www.google.com/maps?q=${mapCenter.lat},${mapCenter.lng}&z=17&t=k&output=embed`}
                className="absolute inset-0 h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <a className="map-external" target="_blank" rel="noopener noreferrer" href={"https://www.google.com/maps?q="+mapCenter.lat+","+mapCenter.lng+"&t=k&z=17"}>Full satellite view <ExternalLink size={13}/></a>
              </>}

            </div>

            {/* Bottom Quick Hotspot Strip */}
            <div className="map-shortcuts"
              style={{
                background: isPoster ? "#ffffff" : "rgba(255,255,255,0.02)",
                borderColor: isPoster ? "#111111" : "rgba(255,255,255,0.08)",
              }}
            >
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider shrink-0 pl-1"
                style={{ color: isPoster ? "#666666" : "#71717a" }}
              >
                Quick links
              </span>
              {KEY_CAMPUS_HOTSPOTS.map((hotspot) => {
                const isActive = selectedId === hotspot.id
                return (
                  <button
                    key={hotspot.id}
                    aria-pressed={isActive} onClick={() => handleSelectBuilding(hotspot.id)}
                    className={`radar-hotspot-chip shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-mono font-bold transition-all ${isActive ? "is-active" : ""}`}
                    style={{
                      background: isActive
                        ? isPoster ? "#111111" : "#34d399"
                        : isPoster ? "#f4efe6" : "rgba(255,255,255,0.04)",
                      color: isActive
                        ? isPoster ? "#ffffff" : "#09090b"
                        : isPoster ? "#111111" : "#d4d4d8",
                      border: isPoster ? "1.5px solid #111111" : "1px solid rgba(255,255,255,0.08)",
                      boxShadow: isPoster ? "2px 2px 0px #111111" : "none",
                    }}
                  >
                    <span>{hotspot.icon}</span>
                    <span>{hotspot.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Selected Landmark Highlight Card */}
          {selectedBuilding && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="radar-card-selected rounded-3xl p-5 sm:p-6"
              style={{
                background: isPoster ? "#ffffff" : "rgba(255,255,255,0.035)",
                border: isPoster ? "2.5px solid #111111" : "1px solid rgba(52,211,153,0.3)",
                boxShadow: isPoster ? "6px 6px 0px #111111" : "0 16px 36px rgba(0,0,0,0.3)",
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl"
                    style={{
                      background: isPoster ? "#f4efe6" : "rgba(255,255,255,0.06)",
                      border: isPoster ? "1.5px solid #111111" : "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    {selectedBuilding.icon}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-black leading-tight sm:text-xl"
                      style={{ color: isPoster ? "#111111" : "#ffffff" }}
                    >
                      {selectedBuilding.name}
                    </h3>
                    <p className="font-mono text-xs font-bold mt-0.5"
                      style={{ color: isPoster ? "#059669" : CATEGORY_META[selectedBuilding.category]?.color || "#34d399" }}
                    >
                      {CATEGORY_META[selectedBuilding.category]?.label} • {selectedBuilding.shortDesc}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedId(null)}
                  className="p-1.5 rounded-xl transition-colors"
                  style={{
                    background: isPoster ? "#f4efe6" : "rgba(255,255,255,0.08)",
                    color: isPoster ? "#111111" : "#d4d4d8",
                    border: isPoster ? "1px solid #111111" : "none",
                  }}
                  title="Close selection"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed"
                style={{ color: isPoster ? "#333333" : "#d4d4d8" }}
              >
                {selectedBuilding.longDesc}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={getDirectionsUrl(selectedBuilding.lat, selectedBuilding.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="radar-btn-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-wider transition-all"
                  style={{
                    background: isPoster ? "#111111" : "#34d399",
                    color: isPoster ? "#ffffff" : "#09090b",
                    border: isPoster ? "2px solid #111111" : "none",
                    boxShadow: isPoster ? "3px 3px 0px #111111" : "0 8px 20px rgba(52,211,153,0.3)",
                  }}
                >
                  <Navigation className="h-3.5 w-3.5" />
                  <span>Get Walking Directions</span>
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>

                {userPos && (
                  <span className="font-mono text-xs font-bold"
                    style={{ color: isPoster ? "#0b7a54" : "#34d399" }}
                  >
                    ~{formatDistance(haversineDistance(userPos.lat, userPos.lng, selectedBuilding.lat, selectedBuilding.lng))} away from your current location
                  </span>
                )}
              </div>
            </motion.div>
          )}
        </div>

        <div className="place-index">
          <h2>Places <span>{filteredBuildings.length}</span></h2>
          {filteredBuildings.length === 0 ? (
            <div className="radar-card rounded-3xl p-8 text-center"
              style={{
                background: isPoster ? "#ffffff" : "rgba(255,255,255,0.03)",
                border: isPoster ? "2px solid #111111" : "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <p className="font-display font-bold text-base" style={{ color: isPoster ? "#111111" : "#ffffff" }}>
                No locations found matching &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-xs mt-1 text-zinc-500">Try searching for &apos;UB&apos;, &apos;TP&apos;, or reset the category filter.</p>
              <button
                onClick={() => { setSearchQuery(""); setCategory("all") }}
                className="radar-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-mono font-bold"
                style={{
                  background: isPoster ? "#111111" : "#34d399",
                  color: isPoster ? "#ffffff" : "#09090b",
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="place-groups">
              {groupedBuildings.map((group) => {
                const isOpen = Boolean(openCategories[group.key])
                return (
                  <div key={group.key} className="radar-card rounded-2xl p-4 transition-all"
                    style={{
                      background: isPoster ? "#ffffff" : "rgba(255,255,255,0.03)",
                      border: isPoster ? "2px solid #111111" : "1px solid rgba(255,255,255,0.08)",
                      boxShadow: isPoster ? "3px 3px 0px #111111" : "none",
                    }}
                  >
                    <button
                      aria-expanded={isOpen} onClick={() => toggleCategory(group.key)}
                      className="w-full flex items-center justify-between py-1 font-mono text-xs font-bold uppercase tracking-wider transition-colors"
                      style={{ color: isPoster ? "#111111" : "#a1a1aa" }}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_META[group.key as BuildingCategory]?.color || "#34d399" }} />
                        <span className="text-sm font-bold">{group.label}</span>
                        <span className="text-[11px] font-normal opacity-70">({group.items.length})</span>
                      </span>
                      <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
                    </button>

                    {isOpen && (
                      <div className="place-rows"
                        style={{ borderColor: isPoster ? "rgba(17,17,17,0.1)" : "rgba(255,255,255,0.08)" }}
                      >
                        {group.items.map((b) => {
                          const isSelected = selectedId === b.id
                          const dist = userPos ? haversineDistance(userPos.lat, userPos.lng, b.lat, b.lng) : null

                          return (
                            <div key={b.id} className="place-row" data-selected={isSelected}>
                              <button type="button" aria-pressed={isSelected} onClick={() => handleSelectBuilding(b.id)}>
                                <span aria-hidden="true">{b.icon}</span>
                                <span>
                                  <strong>{b.name}</strong>
                                  <small>{b.shortDesc}</small>
                                  {dist !== null && <small>{formatDistance(dist)}</small>}
                                </span>
                              </button>
                              <a href={getDirectionsUrl(b.lat, b.lng)}
                                target="_blank" rel="noopener noreferrer"
                                aria-label={"Get walking directions to " + b.name}>
                                <Navigation size={16} /> Directions
                              </a>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  )
}

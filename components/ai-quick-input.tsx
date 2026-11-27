"use client"

import { useState, useRef, useCallback, useEffect, useMemo } from "react"
import { Bot, SendHorizontal, Search, ChevronDown, Map, Users, Check } from "lucide-react"
import { setPendingQuery } from "@/lib/ai-shared"
import { useIsPosterTheme } from "@/lib/theme-context"
import { BUILDINGS, CATEGORY_META } from "@/lib/campus-data"

const LIMIT_KEY = "ai_daily_limit"
const DAILY_LIMIT = 15
type SearchMode = "campus" | "faculty" | "ai"

const SEARCH_MODES = [
  { id: "campus" as const, title: "Explore Campus", short: "Buildings", description: "Find blocks, hostels, food and places", icon: Map, color: "#38bdf8" },
  { id: "faculty" as const, title: "Faculty Finder", short: "Faculty", description: "Find teachers, cabins and departments", icon: Users, color: "#34d399" },
  { id: "ai" as const, title: "Ask edutechsrm AI", short: "Ask AI", description: "Ask a question and get an answer", icon: Bot, color: "#a78bfa" },
]

type FacultySuggestion = { facultyId: string; name: string; designation: string; department: string; staffRoom: string }

function getDailyCount(): number {
  try {
    const saved = localStorage.getItem(LIMIT_KEY)
    if (!saved) return 0
    const parsed = JSON.parse(saved)
    const today = new Date().toISOString().slice(0, 10)
    return parsed.date === today ? parsed.count : 0
  } catch { return 0 }
}

export function AiQuickInput({ onNavigate }: { onNavigate: (tab: any) => void }) {
  const [query, setQuery] = useState("")
  const [mode, setMode] = useState<SearchMode>("campus")
  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false)
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const [facultySuggestions, setFacultySuggestions] = useState<FacultySuggestion[]>([])
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const modeMenuRef = useRef<HTMLDivElement>(null)
  const searchRootRef = useRef<HTMLDivElement>(null)
  const isPoster = useIsPosterTheme()
  const limitReached = mode === "ai" && getDailyCount() >= DAILY_LIMIT
  const selectedMode = SEARCH_MODES.find((option) => option.id === mode) || SEARCH_MODES[0]
  const ModeIcon = selectedMode.icon

  useEffect(() => {
    if (!isModeMenuOpen && !isSuggestionsOpen) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!searchRootRef.current?.contains(event.target as Node)) {
        setIsModeMenuOpen(false)
        setIsSuggestionsOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsModeMenuOpen(false)
        setIsSuggestionsOpen(false)
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick)
    document.addEventListener("keydown", closeOnEscape)
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick)
      document.removeEventListener("keydown", closeOnEscape)
    }
  }, [isModeMenuOpen, isSuggestionsOpen])

  const campusSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (mode !== "campus" || q.length < 2) return []
    return BUILDINGS
      .filter((building) => `${building.name} ${building.shortDesc} ${CATEGORY_META[building.category].label}`.toLowerCase().includes(q))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)))
      .slice(0, 6)
  }, [mode, query])

  useEffect(() => {
    const q = query.trim()
    if (mode !== "faculty" || q.length < 2) {
      setFacultySuggestions([])
      setIsLoadingSuggestions(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setIsLoadingSuggestions(true)
      try {
        const response = await fetch(`/api/finder?q=${encodeURIComponent(q)}&limit=6`, { signal: controller.signal })
        const data = response.ok ? await response.json() as { faculty?: FacultySuggestion[] } : {}
        setFacultySuggestions(data.faculty || [])
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) setFacultySuggestions([])
      } finally {
        if (!controller.signal.aborted) setIsLoadingSuggestions(false)
      }
    }, 250)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [mode, query])

  const submitText = useCallback((value: string) => {
    const text = value.trim()
    if (!text || (mode === "ai" && getDailyCount() >= DAILY_LIMIT)) return

    if (mode === "campus") {
      sessionStorage.setItem("edutechsrm_pending_campus_search", text)
      onNavigate("map")
    } else if (mode === "faculty") {
      sessionStorage.setItem("edutechsrm_pending_faculty_search", text)
      onNavigate("finder")
    } else {
      setPendingQuery(text)
      onNavigate("ai")
    }
    setQuery("")
    setIsSuggestionsOpen(false)
  }, [mode, onNavigate])

  const selectCampusSuggestion = (building: (typeof BUILDINGS)[number]) => {
    sessionStorage.setItem("edutechsrm_pending_campus_search", building.name)
    sessionStorage.setItem("edutechsrm_pending_campus_building_id", String(building.id))
    onNavigate("map")
    setQuery("")
    setIsSuggestionsOpen(false)
  }

  const selectFacultySuggestion = (faculty: FacultySuggestion) => {
    sessionStorage.setItem("edutechsrm_pending_faculty_search", faculty.name)
    onNavigate("finder")
    setQuery("")
    setIsSuggestionsOpen(false)
  }

  const modeColor = mode === "campus" ? "#38bdf8" : mode === "faculty" ? "#34d399" : "#a78bfa"
  const placeholder = limitReached
    ? "Daily AI limit reached"
      : mode === "campus"
      ? "Search buildings…"
      : mode === "faculty"
        ? "Search faculty…"
        : "Ask edutechsrm AI anything…"

  return (
    <div ref={searchRootRef} className="relative w-full">
      <form
        onSubmit={(event) => { event.preventDefault(); submitText(query) }}
        className="relative z-20 rounded-2xl border transition-all duration-200 focus-within:ring-2 focus-within:ring-white/10"
        style={{ background: "var(--card-bg, rgba(24,24,27,0.7))", borderColor: `${modeColor}35` }}
      >
        <div className="flex min-w-0 items-center gap-2.5 px-3 py-2.5 sm:px-4">
          <div ref={modeMenuRef} className="relative shrink-0">
            <button
              type="button"
              aria-label={`Search mode: ${selectedMode.title}`}
              aria-haspopup="menu"
              aria-expanded={isModeMenuOpen}
              onClick={() => setIsModeMenuOpen((open) => !open)}
              className={`flex h-10 w-[132px] items-center gap-2 rounded-xl px-2.5 text-left transition-colors sm:w-[150px] ${isPoster ? "hover:bg-zinc-100" : "hover:bg-white/[0.05]"}`}
              style={{ color: isPoster ? "#111111" : "var(--text-primary, #f4f4f5)" }}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ background: `${modeColor}18`, color: modeColor }}>
                <ModeIcon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold sm:text-xs">{selectedMode.short}</span>
              <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isModeMenuOpen ? "rotate-180" : ""}`} style={{ color: isPoster ? "#71717a" : "#a1a1aa" }} />
            </button>

            {isModeMenuOpen && (
              <div
                role="menu"
                aria-label="Choose search mode"
                className={`absolute left-0 top-full z-50 mt-2 w-[290px] max-w-[calc(100vw-48px)] rounded-2xl p-2 shadow-2xl ${isPoster ? "border-2 border-[#111111] bg-white shadow-[4px_4px_0px_#111111]" : "border border-white/10 bg-[#111318] shadow-black/50"}`}
              >
                <p className={`px-3 pb-1 pt-2 text-[9px] font-bold uppercase tracking-[0.16em] ${isPoster ? "text-zinc-500" : "text-zinc-500"}`}>Search with</p>
                {SEARCH_MODES.map((option) => {
                  const Icon = option.icon
                  const selected = mode === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        setMode(option.id)
                        setIsModeMenuOpen(false)
                        setIsSuggestionsOpen(option.id !== "ai" && query.trim().length >= 2)
                        inputRef.current?.focus()
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${selected ? isPoster ? "bg-zinc-100" : "bg-white/[0.07]" : isPoster ? "hover:bg-zinc-50" : "hover:bg-white/[0.04]"}`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `${option.color}18`, color: option.color }}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-xs font-semibold ${isPoster ? "text-zinc-900" : "text-zinc-100"}`}>{option.title}</span>
                        <span className={`mt-0.5 block text-[10px] leading-snug ${isPoster ? "text-zinc-500" : "text-zinc-400"}`}>{option.description}</span>
                      </span>
                      {selected && <Check className="h-4 w-4 shrink-0" style={{ color: option.color }} />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <div className={`h-7 w-px shrink-0 ${isPoster ? "bg-zinc-200" : "bg-white/10"}`} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              const nextQuery = event.target.value
              setQuery(nextQuery)
              setIsSuggestionsOpen(mode !== "ai" && nextQuery.trim().length >= 2)
            }}
            onFocus={() => {
              if (mode !== "ai" && query.trim().length >= 2) setIsSuggestionsOpen(true)
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setIsSuggestionsOpen(false)
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isSuggestionsOpen && mode !== "ai"}
            aria-controls="dashboard-search-suggestions"
            disabled={limitReached}
            className="h-10 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-zinc-500"
            style={{ color: isPoster ? "#111111" : "var(--text-primary, #f4f4f5)" }}
          />
          <button
            type="submit"
            aria-label={mode === "ai" ? "Ask AI" : "Search"}
            disabled={!query.trim() || limitReached}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all disabled:cursor-not-allowed disabled:opacity-40"
            style={{ background: query.trim() && !limitReached ? `${modeColor}25` : isPoster ? "#f4f4f5" : "rgba(255,255,255,0.04)", color: modeColor }}
          >
            {mode === "ai" ? <SendHorizontal className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>
        </div>
      </form>

      {isSuggestionsOpen && mode !== "ai" && query.trim().length >= 2 && (
        <div
          id="dashboard-search-suggestions"
          role="listbox"
          aria-label={mode === "campus" ? "Campus place suggestions" : "Faculty suggestions"}
          className={`absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl p-2 shadow-2xl ${isPoster ? "border-2 border-[#111111] bg-white shadow-[4px_4px_0px_#111111]" : "border border-white/10 bg-[#111318] shadow-black/50"}`}
        >
          <p className={`px-3 pb-1 pt-2 text-[9px] font-bold uppercase tracking-[0.16em] ${isPoster ? "text-zinc-500" : "text-zinc-500"}`}>
            {mode === "campus" ? "Campus places" : "Faculty matches"}
          </p>
          {mode === "campus" ? campusSuggestions.length > 0 ? campusSuggestions.map((building) => (
            <button
              key={building.id}
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => selectCampusSuggestion(building)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${isPoster ? "hover:bg-zinc-50" : "hover:bg-white/[0.05]"}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-400/10 text-base">{building.icon}</span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-xs font-semibold ${isPoster ? "text-zinc-900" : "text-zinc-100"}`}>{building.name}</span>
                <span className={`mt-0.5 block truncate text-[10px] ${isPoster ? "text-zinc-500" : "text-zinc-400"}`}>{CATEGORY_META[building.category].label} · {building.shortDesc}</span>
              </span>
              <Search className={`h-3.5 w-3.5 shrink-0 ${isPoster ? "text-zinc-400" : "text-zinc-500"}`} />
            </button>
          )) : <p className={`px-3 py-4 text-center text-xs ${isPoster ? "text-zinc-500" : "text-zinc-400"}`}>No campus places match “{query.trim()}”.</p> : isLoadingSuggestions ? (
            <p className={`px-3 py-4 text-center text-xs ${isPoster ? "text-zinc-500" : "text-zinc-400"}`}>Searching faculty…</p>
          ) : facultySuggestions.length > 0 ? facultySuggestions.map((faculty) => (
            <button
              key={faculty.facultyId}
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => selectFacultySuggestion(faculty)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${isPoster ? "hover:bg-zinc-50" : "hover:bg-white/[0.05]"}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-400"><Users className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-xs font-semibold ${isPoster ? "text-zinc-900" : "text-zinc-100"}`}>{faculty.name}</span>
                <span className={`mt-0.5 block truncate text-[10px] ${isPoster ? "text-zinc-500" : "text-zinc-400"}`}>{faculty.designation} · {faculty.staffRoom || faculty.department}</span>
              </span>
              <Search className={`h-3.5 w-3.5 shrink-0 ${isPoster ? "text-zinc-400" : "text-zinc-500"}`} />
            </button>
          )) : <p className={`px-3 py-4 text-center text-xs ${isPoster ? "text-zinc-500" : "text-zinc-400"}`}>No faculty match “{query.trim()}”.</p>}
        </div>
      )}
    </div>
  )
}

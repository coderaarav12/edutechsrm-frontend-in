"use client"

import { useState, useRef, useCallback, useEffect, useMemo } from "react"
import { Search, ArrowUpRight, Map, Users, X } from "lucide-react"
import styles from "./quick-search.module.css"
import { BUILDINGS, CATEGORY_META } from "@/lib/campus-data"

type SearchMode = "campus" | "faculty"

const SEARCH_MODES = [
  { id: "campus" as const, title: "Explore Campus", short: "Buildings", description: "Find blocks, hostels, food and places", icon: Map, color: "#38bdf8" },
  { id: "faculty" as const, title: "Faculty Finder", short: "Faculty", description: "Find teachers, cabins and departments", icon: Users, color: "#34d399" },
]

type FacultySuggestion = { facultyId: string; name: string; designation: string; department: string; staffRoom: string }

export function AiQuickInput({ onNavigate }: { onNavigate: (tab: any) => void }) {
  const [query, setQuery] = useState("")
  const [mode, setMode] = useState<SearchMode>("campus")
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const [facultySuggestions, setFacultySuggestions] = useState<FacultySuggestion[]>([])
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const searchRootRef = useRef<HTMLDivElement>(null)
  const selectedMode = SEARCH_MODES.find((option) => option.id === mode) || SEARCH_MODES[0]

  useEffect(() => {
    if (!isSuggestionsOpen) return
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!searchRootRef.current?.contains(event.target as Node)) {
        setIsSuggestionsOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSuggestionsOpen(false)
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick)
    document.addEventListener("keydown", closeOnEscape)
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick)
      document.removeEventListener("keydown", closeOnEscape)
    }
  }, [isSuggestionsOpen])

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

    setFacultySuggestions([])
    setIsLoadingSuggestions(true)
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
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
    if (!text) return

    if (mode === "campus") {
      sessionStorage.setItem("edutechsrm_pending_campus_search", text)
      onNavigate("map")
    } else if (mode === "faculty") {
      sessionStorage.setItem("edutechsrm_pending_faculty_search", text)
      onNavigate("finder")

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

  const placeholder = mode === "campus" ? "Find a block, hostel or café" : "Search by name or department"
  const open = isSuggestionsOpen && query.trim().length >= 2
  const matches = mode==="campus" ? campusSuggestions.map(place=>({
    id:String(place.id), title:place.name, detail:CATEGORY_META[place.category].label+" · "+place.shortDesc,
    select:()=>selectCampusSuggestion(place)
  })) : facultySuggestions.map(person=>({
    id:person.facultyId, title:person.name, detail:[person.designation,person.staffRoom || person.department].filter(Boolean).join(" · "),
    select:()=>selectFacultySuggestion(person)
  }))
  return <div ref={searchRootRef} className={styles.root}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setIsSuggestionsOpen(false)}}
    onKeyDown={e=>{
      if (e.key==="Escape" && open) {
        inputRef.current?.focus()
        setIsSuggestionsOpen(false)
      }
      if(e.key==="ArrowDown" && !open && query.trim().length>=2){setIsSuggestionsOpen(true);return}
      if(!open || !["ArrowDown","ArrowUp"].includes(e.key))return
      const results=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-result]"))
      if(!results.length)return
      e.preventDefault()
      const index=results.indexOf(document.activeElement as HTMLButtonElement)
      const next=index+(e.key==="ArrowDown"?1:-1)
      if(next<0)inputRef.current?.focus()
      else results[Math.min(next,results.length-1)].focus()
    }}>
    <div className={styles.modes} role="group" aria-label="Search in">
      {SEARCH_MODES.map(({id,short,icon:Icon})=><button key={id} type="button" aria-pressed={mode===id}
        onClick={()=>{
          setMode(id)
          setIsSuggestionsOpen(query.trim().length>=2)
          inputRef.current?.focus()
        }}><Icon size={16}/>{short}</button>)}
    </div>
    <form className={styles.field} onSubmit={e=>{e.preventDefault();submitText(query)}}>
      <Search size={19} aria-hidden/>
      <input ref={inputRef} value={query} placeholder={placeholder} aria-label={selectedMode.title}
        enterKeyHint="search" autoComplete="off"
        onChange={e=>{setQuery(e.target.value);setIsSuggestionsOpen(true)}} onFocus={()=>setIsSuggestionsOpen(true)}/>
      {query && <button type="button" aria-label="Clear search" onClick={()=>{setQuery("");inputRef.current?.focus()}}><X size={17}/></button>}
      <button type="submit" disabled={!query.trim()} aria-label="Search">
        <ArrowUpRight size={20}/>
      </button>
    </form>
    {open && <div className={styles.results} aria-label="Search suggestions">
      <p role="status">{mode==="faculty" && isLoadingSuggestions?"Finding faculty…":matches.length ? (mode==="campus"?"Campus places":"Faculty matches"):"No matches. Try another name."}</p>
      {matches.map(item=><button type="button" data-result key={item.id} onMouseDown={e=>e.preventDefault()} onClick={item.select}>
        <selectedMode.icon size={18}/><span><strong>{item.title}</strong><small>{item.detail}</small></span><ArrowUpRight size={16}/>
      </button>)}
    </div>}
  </div>
}

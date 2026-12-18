"use client"

import { SubjectResourcesLink } from "./subject-resources-link"

import { SyncButton } from "./sync-button"
import { PageTitle } from "./page-title"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  BookOpen, LogIn, User, Clock, Award,
  GraduationCap, Beaker, BookText, Search, ChevronDown, MapPin,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth-context"
import { useIsPosterTheme } from "@/lib/theme-context"
import { LoginModal } from "./login-modal"

function getTypeIcon(type: string) {
  const t = type?.toLowerCase()
  if (t === "theory") return <BookText className="w-3 h-3" />
  if (t?.includes("lab") || t === "practical") return <Beaker className="w-3 h-3" />
  return <BookOpen className="w-3 h-3" />
}

export function CoursesSection() {
  const isPoster = useIsPosterTheme()
  const { isAuthenticated, courses, timetable, isLoading, refreshData, user } = useAuth()
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState<"all" | "Theory" | "Lab">("all")
  const [expandedCode, setExpandedCode] = useState<string | null>(null)
  const [isDesktop, setIsDesktop] = useState(false)
  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024)
    check()
    window.addEventListener("resize", check)
    return () => window.removeEventListener("resize", check)
  }, [])

  // Room lookup from timetable — collect all distinct rooms per code
  const codeToRooms = (timetable as any[]).reduce((map: Record<string, Set<string>>, slot: any) => {
    if (slot.code && slot.room) {
      if (!map[slot.code]) map[slot.code] = new Set()
      map[slot.code].add(slot.room)
    }
    return map
  }, {})

  // Deduplicate courses intelligently:
  // - Same code + same name = same subject split into Theory/Lab components → keep highest-credit entry only
  // - Same code + different name = genuinely different subjects that share a code → keep both
  const uniqueCourses: any[] = (() => {
    const byCode = new Map<string, any[]>()
    ;(courses as any[]).forEach((c: any) => {
      const list = byCode.get(c.code) || []
      list.push(c)
      byCode.set(c.code, list)
    })
    const result: any[] = []
    byCode.forEach((entries) => {
      if (entries.length === 1) {
        result.push(entries[0])
        return
      }
      // Check if all entries share a related name (one contains another, e.g. "Python" vs "Python Lab")
      const names = entries.map(e => e.name?.trim().toLowerCase() || "")
      const firstName = names[0]
      const allRelated = names.every(n => n.includes(firstName) || firstName.includes(n))
      if (allRelated) {
        // Same subject — pick the entry with the highest credits
        const best = entries.reduce((a, b) => (b.credits || 0) > (a.credits || 0) ? b : a)
        result.push(best)
      } else {
        // Different subjects sharing a code — keep all of them
        result.push(...entries)
      }
    })
    return result
  })()

  const totalCredits = uniqueCourses.reduce((s, c) => s + (c.credits || 0), 0)
  const theoryCount = uniqueCourses.filter(c => c.type === "Theory").length
  const labCount = uniqueCourses.filter(c => c.type === "Lab" || c.type === "Practical" || c.type === "Lab Based Theory").length

  const filteredCourses = uniqueCourses.filter(course => {
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      course.name?.toLowerCase().includes(q) ||
      course.code?.toLowerCase().includes(q) ||
      course.faculty?.toLowerCase().includes(q)
    const matchesType =
      typeFilter === "all" ||
      course.type === typeFilter ||
      (typeFilter === "Lab" && (course.type === "Practical" || course.type?.includes("Lab")))
    return matchesSearch && matchesType
  })

  if (!isAuthenticated) {
    return (
      <div className="min-h-full pt-[3.75rem] pb-20 px-3 sm:px-4 lg:px-8 lg:pb-8 w-full flex items-center justify-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 ring-1 ring-white/5 flex items-center justify-center">
            <GraduationCap className="w-10 h-10 text-emerald-400" />
          </div>
          <h2 className="text-3xl font-bold mb-4 text-zinc-100">Your Courses</h2>
          <p className="text-zinc-500 max-w-md mx-auto mb-8">
            Login with your SRM Academia credentials to see your registered courses.
          </p>
          <Button size="lg" onClick={() => setIsLoginOpen(true)}
            className="bg-gradient-to-r from-emerald-500 to-emerald-400 text-zinc-950 hover:opacity-90 font-bold">
            <LogIn className="w-5 h-5 mr-2" />Connect to SRM Academia
          </Button>
        </motion.div>
        <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      </div>
    )
  }

  return (
    <div className="min-h-full pt-[3.75rem] pb-20 px-3 sm:px-4 lg:px-8 lg:pb-8 w-full">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        className="section-intro flex justify-between items-start mb-8">
        <div>
          <PageTitle page="courses" label="Academics">My <em>courses</em></PageTitle>
          <p className={`text-xs mt-1 ${isPoster ? "text-[#555555]" : "text-zinc-500"}`}>
            {user?.specialization || user?.program} · Sem {user?.semester} · {uniqueCourses.length} subjects
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SyncButton subject="courses" onSync={refreshData} busy={isLoading} />
        </div>
      </motion.div>

      {/* Hero stats */}
      <dl className="course-totals">
        {[
          ["Courses", uniqueCourses.length],
          ["Credits", totalCredits],
          ["Theory", theoryCount],
          ["Labs", labCount]
        ].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>

      {/* Search + filter */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
        className="space-y-3 mb-6">
        <div className="relative">
          <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${isPoster ? "text-[#111111]" : "text-zinc-500"}`} />
          <input
            placeholder="Search courses, faculty..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className={`w-full rounded-xl px-4 py-2.5 text-sm transition-all pl-9 ${
              isPoster
                ? "bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] text-[#111111] placeholder-[#777777] focus:outline-none"
                : "bg-zinc-950 border border-white/5 text-zinc-300 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 placeholder-zinc-700"
            }`}
          />
        </div>
        <div className="flex items-center gap-2">
          <div className={`view-switch flex rounded-xl p-1 ${
            isPoster
              ? "bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
              : "bg-zinc-900 border border-white/5"
          }`}>
            {(["all", "Theory", "Lab"] as const).map(f => (
              <button key={f} aria-pressed={typeFilter === f} onClick={() => setTypeFilter(f)}
                className={`px-4 py-1.5 text-xs font-bold transition-all rounded-lg ${
                  typeFilter === f
                    ? isPoster
                      ? "bg-[#111111] text-white shadow-sm border border-[#111111]"
                      : "bg-zinc-800 text-zinc-100 shadow-md border border-white/5"
                    : isPoster
                      ? "text-[#555555] hover:text-[#111111]"
                      : "text-zinc-500 hover:text-zinc-300"
                }`}>
                {f === "all" ? "All" : f === "Theory" ? "Theory" : "Labs"}
              </button>
            ))}
          </div>
          <span className={`ml-auto text-[10px] font-bold uppercase tracking-widest ${isPoster ? "text-[#555555]" : "text-zinc-600"}`}>
            {filteredCourses.length}/{uniqueCourses.length}
          </span>
        </div>
      </motion.div>

      {/* Course cards */}
      <div className="course-catalog">
        {filteredCourses.map((course, idx) => {
          const courseKey = JSON.stringify([course.code, course.name])
          const isOpen = expandedCode === courseKey
          const facultyClean = course.faculty?.replace(/\s*\(\d+\)\s*$/, "").trim() || "—"
          const courseRooms = codeToRooms[course.code]
          const roomList = courseRooms?.size
            ? [...courseRooms].filter(Boolean)
            : [course.roomNo || course.room || "—"].filter(Boolean)


          return (
            <motion.div
              key={courseKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              className="course-entry relative overflow-hidden"
            >
              {!isDesktop && (
                <button className="course-summary" aria-expanded={isOpen}
                  onClick={() => setExpandedCode(isOpen ? null : courseKey)}>
                  <span className="course-code">{course.code}<ChevronDown size={17} aria-hidden /></span>
                  <strong>{course.name}</strong>
                  <span className="course-meta">{getTypeIcon(course.type)}{course.type}
                    <span>{course.credits} {course.credits === 1 ? "credit" : "credits"}</span>
                  </span>
                </button>
              )}

              {isDesktop && (
                <header>
                  <div><span>{course.code}</span><span className="course-meta">{getTypeIcon(course.type)}{course.type}</span></div>
                  <h3>{course.name}</h3>
                </header>
              )}
              {(isDesktop || isOpen) && (
                <><dl className="course-details">
                  <div><dt>Credits</dt><dd>{course.credits}</dd></div>
                  <div><dt>Slot</dt><dd>{course.slot || "TBA"}</dd></div>
                  <div><dt>Room</dt><dd>{roomList.join(" / ") || "TBA"}</dd></div>
                  <div><dt><User size={15}/>Faculty</dt><dd>{facultyClean}</dd></div>
                </dl><SubjectResourcesLink name={course.name || ""}/></>
              )}
            </motion.div>
          )
        })}
      </div>

      {filteredCourses.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
          <p className={`text-sm ${isPoster ? "text-[#555555]" : "text-zinc-500"}`}>No courses matching your search</p>
        </motion.div>
      )}
    </div>
  )
}

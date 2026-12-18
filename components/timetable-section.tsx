"use client"

import { PlannerDownload } from "./planner-download"
import { TimetableWeek } from "./timetable-week"
import { SyncButton } from "./sync-button"
import { PageTitle } from "./page-title"
import React, { useEffect, useMemo, useRef, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  BookOpen, LogIn,
  ChevronLeft, ChevronRight, Calendar, List, Grid3X3,
  Download, Sunrise, Clock3, Trash2, CalendarDays,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useIsPosterTheme } from "@/lib/theme-context"
import { LoginModal } from "./login-modal"
import { expandCustomClassesByDate, useCustomPlanner } from "@/lib/custom-planner"
import { useStudentPortal } from "@/lib/student-portal-context"

import { TIME_SLOTS } from "@/lib/today-plan"

const WEEKDAYS  = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const FULL_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

// ─── helpers ────────────────────────────────────────────────────────────────

function formatLocalDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function getDaysFrom(baseDate: Date, length: number) {
  const todayStr = formatLocalDate(new Date())
  return Array.from({ length }, (_, i) => {
    const d = new Date(baseDate)
    d.setDate(baseDate.getDate() + i)
    const dow = d.getDay()
    return {
      date: formatLocalDate(d),
      dayName: FULL_DAYS[dow],
      shortDay: WEEKDAYS[dow],
      dayNum: d.getDate(),
      month: d.toLocaleDateString("en-US", { month: "short" }),
      isWeekend: dow === 0 || dow === 6,
      isToday: formatLocalDate(d) === todayStr,
    }
  })
}


function getThisWeekSunday() {
  const today = new Date()
  const d = new Date(today)
  d.setDate(today.getDate() - today.getDay())
  d.setHours(0, 0, 0, 0)
  return d
}

function customMinutes(time:string) {
  const [h,m] = time.split(":").map(Number)
  return h*60+m
}

function toMins(t: string) {
  if (!t) return 0
  const [h, m] = t.trim().replace(/\s/g, "").split(":").map(Number)
  const hours = h || 0
  const mins  = m || 0
  // TIME_SLOTS use 12-hr format without AM/PM for afternoon (e.g. "01:20" = 13:20).
  // Any hour ≤ 6 after the morning block must be PM — shift by 12.
  // Morning classes run 8:00–12:25, afternoon from 12:30 onwards.
  // So hours 1–6 that appear as end/start times of slots 6–12 are actually 13–18.
  // Simple rule: if parsed hour < 7, treat as PM (+12).
  const adjusted = hours < 7 ? hours + 12 : hours
  return adjusted * 60 + mins
}

function getSlotEnd(hour: number) {
  const slot = TIME_SLOTS.find((s) => s.hour === hour)
  return slot ? toMins(slot.time.split(" - ")[1]) : 0
}

function getSlotStart(hour: number) {
  const slot = TIME_SLOTS.find((s) => s.hour === hour)
  return slot ? toMins(slot.time.split(" - ")[0]) : 0
}

function getClassStartMins(classData: any) {
  if (classData?.custom && classData?.startTime) return customMinutes(classData.startTime)
  return getSlotStart(classData?.hour)
}

function getClassEndMins(classData: any) {
  if (classData?.custom && classData?.endTime) return customMinutes(classData.endTime)
  return getSlotEnd(classData?.hour)
}

// ─── Day classes list (extracted to avoid IIFE in JSX) ──────────────────────

function DayClassesList({
  selectedDayClasses, selectedDay, children,
  dateToHoliday, assignments, updateAssignment, removeAssignment,
}: {
  selectedDayClasses: any[]
  selectedDay: ReturnType<typeof getDaysFrom>[0] | undefined
  children: React.ReactNode
  dateToHoliday: Record<string, string>
  assignments?: any[]
  updateAssignment?: (id: string, updates: any) => void
  removeAssignment?: (id: string) => void
}) {
  const dayAssignments = assignments?.filter(
    (a: any) => a.status !== "done" && a.dueDate === selectedDay?.date
  ) || []

  if (!selectedDayClasses.length && !dayAssignments.length) {
    const holiday = selectedDay && dateToHoliday[selectedDay.date]
    return <div className="day-off" key={selectedDay?.date}>
      <svg viewBox="0 0 110 78" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <g className="day-sun">
          <circle cx="55" cy="51" r="23" fill="currentColor"/>
          {[-72,-36,0,36,72].map(a=><path key={a} transform={"rotate("+a+" 55 51)"} d="M55 18v-8"/>)}
        </g>
        <path fill="var(--surface)" stroke="none" d="M0 51h110v27H0z"/>
        <path d="M7 51h96m-79 9h62m-47 9h32"/>
      </svg>
      <div><small>{holiday?"Holiday":selectedDay?.isWeekend?"Weekend":"Free day"}</small>
        <h3>{holiday || selectedDay?.dayName}</h3><p>No classes scheduled</p>
      </div>
    </div>
  }

  return (
    <div className="space-y-3">
      {children}
      {/* Assignments due */}
      {dayAssignments.length > 0 && (() => {
        return (
          <div className="pt-4 mt-3 border-t border-white/5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-0.5 h-4 rounded-full bg-emerald-400/60" />
              <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Assignments due</p>
              <span className="text-[9px] text-zinc-600 font-bold">{dayAssignments.length}</span>
            </div>
            <div className="space-y-2">
              {dayAssignments.map((a: any) => {
                const nextStatus = a.status === "todo" ? "in_progress" : a.status === "in_progress" ? "done" : "todo"
                return (
                  <div key={a.id}
                    className="group bg-zinc-900/40 ring-1 ring-white/5 rounded-2xl p-4 hover:ring-zinc-700 hover:bg-zinc-900/60 transition-all relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 via-emerald-500/0 to-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="flex items-center gap-3 relative z-10">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ring-1 ${
                        a.priority === "high" ? "bg-rose-500/10 ring-rose-500/20" : a.priority === "medium" ? "bg-amber-400/10 ring-amber-400/20" : "bg-emerald-500/10 ring-emerald-500/20"
                      }`}>
                        <Clock3 className={`w-4 h-4 ${a.priority === "high" ? "text-rose-400" : a.priority === "medium" ? "text-amber-400" : "text-emerald-400"}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-zinc-200">{a.title}</p>
                          {a.course && (
                            <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg ring-1 text-emerald-400 bg-emerald-500/10 border-emerald-500/20">
                              {a.course}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {a.dueTime ? `Due by ${a.dueTime}` : "All day"}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <button onClick={() => updateAssignment?.(a.id, { status: nextStatus })}
                            className={`text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg ring-1 transition-all hover:opacity-80 ${
                              nextStatus === "in_progress"
                                ? "text-cyan-400 bg-cyan-500/10 border-cyan-500/20"
                                : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                            }`}>
                            {nextStatus === "in_progress" ? "In Progress" : "Done"}
                          </button>
                          <button onClick={() => removeAssignment?.(a.id)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })()}

    </div>
  )
}

type TabType = "dashboard" | "timetable" | "attendance" | "courses" | "marks" | "calendar" | "gradex" | "about" | "planner" | "notes" | "updates" | "exams"

// ─── Main component ──────────────────────────────────────────────────────────

export function TimetableSection({ onNavigate }: { onNavigate?: (tab: TabType) => void }) {
  const {
    isAuthenticated, timetable, timetableMetadata,
    courses, calendar, dateToDoMap,
    isLoading, refreshData, user,
  } = useAuth()
  const isPoster = useIsPosterTheme()
  const { portalData } = useStudentPortal()
  const { customClasses, assignments, updateAssignment, removeAssignment } = useCustomPlanner()

  const [isLoginOpen,      setIsLoginOpen]      = useState(false)
  const [viewMode,         setViewMode]          = useState<"today" | "list" | "week">("today")
  const [download,setDownload] = useState(false)
  const [showDayOrder,     setShowDayOrder]      = useState(false)
  const dayButtonRefs = useRef<(HTMLButtonElement | null)[]>([])
  const dayScrollRef  = useRef<HTMLDivElement | null>(null)

  const [baseDate, setBaseDate] = useState(() => getThisWeekSunday())
  const navStartDate = useMemo(() => {
    const d = new Date(baseDate)
    d.setDate(baseDate.getDate() - 7)
    return d
  }, [baseDate])
  const navDays = useMemo(() => getDaysFrom(navStartDate, 21), [navStartDate])

  const [selectedDayIndex, setSelectedDayIndex] = useState(() => new Date().getDay() + 7)
  const hasUpcomingEndsemExam = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const twoWeeksLater = new Date(today)
    twoWeeksLater.setDate(today.getDate() + 14)
    return (portalData?.examTimetable || []).some((exam) => {
      if (!exam.scheduled || !exam.examDate) return false
      const parsed = new Date(`${exam.examDate}T00:00:00`)
      return !Number.isNaN(parsed.getTime()) && parsed >= today && parsed <= twoWeeksLater
    })
  }, [portalData?.examTimetable])

  useEffect(() => {
    const rail = dayScrollRef.current
    const selected = dayButtonRefs.current[selectedDayIndex]
    if (!rail || !selected) return
    const center = () => {
      const rect = selected.getBoundingClientRect()
      rail.scrollLeft += rect.left - rail.getBoundingClientRect().left + (rect.width - rail.clientWidth)/2
    }
    center()
    const observer = new ResizeObserver(center)
    observer.observe(rail)
    return () => observer.disconnect()
  }, [selectedDayIndex, baseDate, viewMode])

  const selectedDay   = navDays[selectedDayIndex]
  const weekStart = Math.floor(selectedDayIndex / 7)*7
  const weekDays = navDays.slice(weekStart,weekStart+7)
  const shiftWeek = (weeks:number) => {
    const next = new Date(baseDate)
    next.setDate(next.getDate()+7*weeks)
    setBaseDate(next)
  }

  const goToPrevDay = () => {
    if (selectedDayIndex > 0) { setSelectedDayIndex((p) => p - 1) }
    else { const nb = new Date(baseDate); nb.setDate(baseDate.getDate() - 7); setBaseDate(nb); setSelectedDayIndex(6) }
  }
  const goToNextDay = () => {
    if (selectedDayIndex < navDays.length - 1) { setSelectedDayIndex((p) => p + 1) }
    else { const nb = new Date(baseDate); nb.setDate(baseDate.getDate() + 7); setBaseDate(nb); setSelectedDayIndex(14) }
  }
  const goToToday = () => { setBaseDate(getThisWeekSunday()); setSelectedDayIndex(new Date().getDay() + 7) }

  const dayOrderToClasses = useMemo(() => {
    const map: Record<number, typeof timetable> = {}
    timetable.forEach((slot: any) => {
      const do_ = slot.day_order ?? (slot.day ? Number(slot.day) : undefined)
      if (do_ == null || Number.isNaN(Number(do_))) return
      const doNum = Number(do_)
      if (!map[doNum]) map[doNum] = []
      if (!map[doNum].find((s: any) => s.hour === slot.hour && s.code === slot.code)) map[doNum].push(slot)
    })
    Object.keys(map).forEach((k) => {
      if (Array.isArray(map[Number(k)])) {
        map[Number(k)].sort((a: any, b: any) => a.hour - b.hour)
      }
    })
    return map
  }, [timetable])

  const finalDateToDayOrder = useMemo(()=>({...timetableMetadata?.dateTodayOrder,...dateToDoMap}),[dateToDoMap,timetableMetadata])
  const customClassesByDate = useMemo(() => expandCustomClassesByDate(customClasses, finalDateToDayOrder), [customClasses, finalDateToDayOrder])

  const dateToHoliday = useMemo(() => {
    const map: Record<string, string> = {}
    calendar.forEach((event: any) => {
      if (event.type === "holiday") {
        map[event.date] = event.title.replace(/ - Holiday$/i, "").replace(/ - holiday$/i, "").trim()
      }
    })
    return map
  }, [calendar])

  const dateToClasses = useMemo(() => {
    const map: Record<string, typeof timetable> = {}

    // Group timetable entries directly by their date field
    timetable.forEach((slot) => {
      if (!slot.date) return
      if (!map[slot.date]) map[slot.date] = []
      if (!map[slot.date].find((s: any) => s.hour === slot.hour && s.code === slot.code)) {
        map[slot.date].push(slot)
      }
    })

    // Sort each date's classes by hour
    Object.keys(map).forEach((date) => {
      if (Array.isArray(map[date])) {
        map[date].sort((a: any, b: any) => a.hour - b.hour)
      }
    })

    // Ensure visible navigation dates exist — fall back to day_order-based schedule
    navDays.forEach((day) => {
      if (!map[day.date] && !day.isWeekend && !dateToHoliday[day.date]) {
        const dayOrder = finalDateToDayOrder[day.date]
        if (dayOrder && dayOrderToClasses[dayOrder]) {
          map[day.date] = dayOrderToClasses[dayOrder].map((slot: any) => ({
            ...slot,
            date: day.date,
            day: new Date(day.date).toLocaleDateString("en-US", { weekday: "short" }).toLowerCase(),
          }))
        } else {
          map[day.date] = []
        }
      }
    })

    return map
  }, [navDays, timetable, finalDateToDayOrder, dayOrderToClasses, dateToHoliday])

  const selectedDayOrder = selectedDay ? finalDateToDayOrder[selectedDay.date] : undefined

  function resolveLesson(c:any) {
    const matches = c.custom ? [] : courses.filter(course=>course.code===c.code)
    const course = matches.find(course=>c.slot && course.slot===c.slot) ?? matches.find(course=>c.type && course.type===c.type) ?? (matches.length===1 ? matches[0] : undefined)
    return {
      ...c, name:course?.name || c.name || c.code, credits:course?.credits,
      faculty:c.faculty || course?.faculty, slot:c.slot?.trim() || course?.slot?.trim(), type:c.type || course?.type,
      start:getClassStartMins(c), end:getClassEndMins(c),
    }
  }

  function scheduleFor(day:ReturnType<typeof getDaysFrom>[number]) {
    const scheduled = dateToClasses[day.date] || []
    const personal = (customClassesByDate[day.date] || []).map(c=>({...c,custom:true}))
    const lessons = [...scheduled,...personal].map(resolveLesson).sort((a,b)=>a.start-b.start)
    return {...day,lessons,order:finalDateToDayOrder[day.date],holiday:lessons.length?undefined:dateToHoliday[day.date]}
  }

  const currentSchedule = selectedDay && scheduleFor(selectedDay)
  const selectedDayClasses = currentSchedule?.lessons ?? []
  const uniqueCourses = new Set(timetable.map((t: any) => t.code)).size
  const totalCredits  = Array.isArray(courses)
    ? Array.from(
        (courses as any[]).reduce((m, c) => { if (!m.has(c.code)) m.set(c.code, c); return m }, new Map()).values()
      ).reduce((s: number, c: any) => s + (c.credits || 0), 0)
    : 0

  function exportGroups() {
    return [1,2,3,4,5].map(order=>{
      const personal=customClasses.filter(c=>c.repeatMode==="day_order" && c.dayOrder===order).map(c=>({...c,custom:true}))
      const lessons=[...(dayOrderToClasses[order] || []),...personal].map(resolveLesson).sort((a,b)=>a.start-b.start)
      return {title:"Day order "+order,lessons}
    })

  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-full pt-[3.75rem] pb-20 px-3 sm:px-4 lg:px-8 lg:pb-8 w-full">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-zinc-900/60 ring-1 ring-white/5  rounded-3xl p-8  overflow-hidden relative text-center">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center bg-emerald-500/10 ring-1 ring-emerald-500/20">
            <BookOpen className="w-7 h-7 text-emerald-400" />
          </div>
          <h2 className="text-3xl font-bold text-zinc-100 tracking-tight font-display mb-4">Connect to View Timetable</h2>
          <p className="text-sm mb-8 max-w-xs mx-auto px-4 text-zinc-500">
            Login with your SRM Academia credentials to sync your timetable.
          </p>
          <motion.button whileTap={{ scale: 0.96 }} onClick={() => setIsLoginOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20  px-6 py-3 rounded-xl transition-all border border-emerald-500/20">
            <LogIn className="w-4 h-4" /> Connect to SRM Academia
          </motion.button>
        </motion.div>
        <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
      </div>
    )
  }

  return (
    <div className="min-h-full pt-[3.75rem] pb-20 px-3 sm:px-4 lg:px-8 lg:pb-8 w-full">

        {/* ── Header ── */}
        {download && <PlannerDownload groups={exportGroups()} close={()=>setDownload(false)}/>}
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-6 schedule-head">
          <div className="schedule-controls">
            <div className="flex items-center gap-2">
              <div className="schedule-actions hidden md:flex items-center gap-1.5">
                <motion.button whileTap={{ scale: 0.9 }} onClick={()=>setDownload(true)}
                  className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl transition-all ${
                    isPoster
                      ? "bg-white text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-zinc-50"
                      : "text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20"
                  }`}>
                  <Download className="w-3.5 h-3.5" />
                  Download
                </motion.button>
                <motion.button whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    window.history.replaceState(null, "", "#custom-class")
                    onNavigate?.("about")
                  }}
                  className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl transition-all ${
                    isPoster
                      ? "bg-white text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-zinc-50"
                      : "text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20"
                  }`}>
                  <BookOpen className="w-3.5 h-3.5" />
                  Add class
                </motion.button>
              </div>
              <div className={`view-switch flex rounded-lg p-0.5 ${
                isPoster
                  ? "bg-[#e8e6dc] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                  : "bg-zinc-900 border border-white/5 shadow-inner"
              }`}>
                {(["today", "list", "week"] as const).map((mode, i) => (
                  <motion.button key={mode} whileTap={{ scale: 0.9 }} aria-pressed={viewMode === mode} onClick={() => setViewMode(mode)}
                    className={`h-7 w-7 flex items-center justify-center rounded transition-all cursor-pointer ${
                      viewMode === mode
                        ? isPoster
                          ? "bg-[#111111] text-white border-2 border-[#111111] shadow-[1px_1px_0px_#111111] keep-white"
                          : "bg-zinc-800 text-zinc-100 shadow-md border border-white/5"
                        : isPoster
                          ? "text-[#111111] hover:bg-black/10"
                          : "text-zinc-500 hover:text-zinc-300"
                    }`}
                    style={isPoster && viewMode !== mode ? { color: "#111111" } : undefined}
                    aria-label={["Day view","List view","Grid view"][i]} title={mode === "today" ? "Day View" : mode === "list" ? "List View" : "Week View"}>
                    {i === 0 ? <Calendar className="w-3.5 h-3.5" strokeWidth={isPoster ? 2.5 : 2} /> : i === 1 ? <List className="w-3.5 h-3.5" strokeWidth={isPoster ? 2.5 : 2} /> : <Grid3X3 className="w-3.5 h-3.5" strokeWidth={isPoster ? 2.5 : 2} />}
                    <span>{["Day","List","Grid"][i]}</span>
                  </motion.button>
                ))}
              </div>
              <SyncButton subject="timetable" onSync={refreshData} busy={isLoading} />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex-1 min-w-0">
              <PageTitle page="timetable" label="Academics">My <em>timetable</em></PageTitle>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                  isPoster
                    ? "bg-white text-[#111111] border border-[#111111] shadow-[1px_1px_0px_#111111]"
                    : "bg-zinc-800/60 text-zinc-300 ring-1 ring-white/5"
                }`}>
                  {user?.specialization || timetableMetadata?.section || "CS AIML"}
                </span>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                  isPoster
                    ? "bg-white text-[#111111] border border-[#111111] shadow-[1px_1px_0px_#111111]"
                    : "bg-zinc-800/60 text-zinc-300 ring-1 ring-white/5"
                }`}>
                  Batch {timetableMetadata?.batch || "1"}
                </span>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                  isPoster
                    ? "bg-white text-[#111111] border border-[#111111] shadow-[1px_1px_0px_#111111]"
                    : "bg-zinc-800/60 text-zinc-300 ring-1 ring-white/5"
                }`}>
                  {uniqueCourses} courses
                </span>
              </div>
            </div>

            {/* Day order info popup */}
            {selectedDayOrder && (
              <div className="shrink-0">
                <div className={`rounded-xl px-3 py-2 ${
                  isPoster
                    ? "bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                    : "bg-zinc-900/80 ring-1 ring-white/5"
                }`}>
                  <p className={`text-[8px] font-bold uppercase tracking-widest mb-0.5 ${isPoster ? "text-zinc-600 font-mono" : "text-zinc-500"}`}>Day Order</p>
                  <p className={`text-base font-black font-display text-center ${isPoster ? "text-[#111111]" : "text-zinc-100"}`}>{selectedDayOrder}</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Mobile action buttons */}
        <div className="md:hidden flex items-center gap-2 mb-6">
          <motion.button whileTap={{ scale: 0.98 }} onClick={()=>setDownload(true)}
            className={`flex-1 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider px-4 py-3 rounded-xl transition-all ${
              isPoster
                ? "bg-white text-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-zinc-50"
                : "text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20"
            }`}>
            <Download className="w-4 h-4" />
            Download
          </motion.button>
          <motion.button whileTap={{ scale: 0.98 }}
            onClick={() => {
              window.history.replaceState(null, "", "#custom-class")
              onNavigate?.("about")
            }}
            className={`flex-1 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider px-4 py-3 rounded-xl transition-all ${
              isPoster
                ? "bg-white text-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-zinc-50"
                : "text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20"
            }`}>
            <BookOpen className="w-4 h-4" />
            Add class
          </motion.button>
        </div>

        {hasUpcomingEndsemExam ? (
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate?.("exams")}
            className={`md:hidden -mt-3 mb-6 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold uppercase tracking-wider transition-all ${
              isPoster
                ? "bg-white text-rose-700 border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-rose-50"
                : "border-rose-400/25 bg-rose-400/[0.08] text-rose-300 hover:bg-rose-400/[0.14]"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Endsem Exam Timetable
            <ChevronRight className="h-4 w-4" />
          </motion.button>
        ) : (
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate?.("calendar")}
            className={`md:hidden -mt-3 mb-6 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold uppercase tracking-wider transition-all ${
              isPoster
                ? "bg-white text-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-zinc-50"
                : "border-white/10 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800/80"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Academic Calendar
            <ChevronRight className="h-4 w-4" />
          </motion.button>
        )}

        {/* ── 3-Week Navigation ── */}
        {viewMode === "today" && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
            <div className="day-picker">
              <button aria-label="Previous day" onClick={goToPrevDay}><ChevronLeft size={17}/></button>
              <div ref={dayScrollRef} className="date-rail">
                {navDays.map((day,index)=>{
                  const holiday = !dateToClasses[day.date]?.length && !customClassesByDate[day.date]?.length && dateToHoliday[day.date]
                  return <button key={day.date} ref={node=>{ dayButtonRefs.current[index]=node }}
                    aria-current={day.isToday?"date":undefined} aria-pressed={selectedDayIndex===index}
                    title={holiday || day.dayName} aria-label={day.dayName+" "+day.date+(holiday?", Holiday, "+holiday:"")}
                    data-schedule-date={day.date} onClick={()=>setSelectedDayIndex(index)}>
                    <span>{day.shortDay}</span><strong>{day.dayNum}</strong>
                    {day.isToday?<span className="today-tag">Today</span>:holiday?<Sunrise className="rail-holiday" size={15} aria-hidden/>:null}
                  </button>
                })}
              </div>
              <button aria-label="Next day" onClick={goToNextDay}><ChevronRight size={17}/></button>
            </div>

            {!selectedDay?.isToday && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="flex justify-center mt-3">
                <motion.button whileTap={{ scale: 0.95 }} onClick={goToToday} className="jump-today">
                  <Calendar className="w-3.5 h-3.5" /> Back to Today
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* ── Views ── */}
        <AnimatePresence mode="wait">

          {/* Today / Day view */}
          {viewMode === "today" && (
            <motion.div
              key={selectedDay?.date}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              {/* Day header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="selected-date-mark" />
                  <h2 className={`text-lg font-bold tracking-tight ${isPoster ? "text-[#111111]" : "text-zinc-100"}`}>{selectedDay?.dayName}</h2>
                </div>
                <p className={`text-xs ${isPoster ? "text-zinc-600 font-medium" : "text-zinc-500"}`}>{selectedDay?.dayNum} {selectedDay?.month}</p>
              </div>

              {/* Class list — no IIFE, no bracket artifacts */}
              <DayClassesList
                selectedDayClasses={selectedDayClasses}
                selectedDay={selectedDay}
                dateToHoliday={dateToHoliday}
                assignments={assignments}
                updateAssignment={updateAssignment}
                removeAssignment={removeAssignment}
              >
                {currentSchedule && <TimetableWeek mode="today" days={[currentSchedule]} />}
              </DayClassesList>
            </motion.div>
          )}

          {viewMode !== "today" && <TimetableWeek
            key={viewMode} mode={viewMode} shift={shiftWeek} today={goToToday}
            openDay={i=>{setSelectedDayIndex(weekStart+i);setViewMode("today")}}
            days={weekDays.map(scheduleFor)}
          />}

        </AnimatePresence>

        {/* ── Stats bar ── */}
        {viewMode==="today" && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          className="mt-6 bg-zinc-900/60 ring-1 ring-white/5  rounded-2xl p-4 ">
          <div className="grid grid-cols-3 divide-x divide-white/5">
            {[
              { value: uniqueCourses,             label: "courses", color: "text-blue-400" },
              { value: totalCredits,              label: "credits", color: "text-emerald-400" },
              { value: selectedDayClasses.length, label: selectedDay?.isToday ? "today" : "classes", color: "text-teal-400" },
            ].map((stat, i) => (
              <div key={i} className="px-4 py-2 text-center">
                <p className={`text-lg font-black ${stat.color}`}>{stat.value}</p>
                <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </motion.div>}
    </div>
  )
}

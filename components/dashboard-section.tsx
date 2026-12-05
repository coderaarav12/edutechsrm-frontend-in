"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import gsap from "gsap"
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Calculator,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Coffee,
  Clock3,
  FileText,
  Heart,
  IdCard,
  Map as MapIcon,
  Megaphone,
  Moon,
  Palette,
  Pencil,
  Sparkles,
  Sun,
  SunMedium,
  Sunset,
  TrendingUp,
  ChevronRight,
  User,
  Mail,
  Phone,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useStudentPortal } from "@/lib/student-portal-context"
import { useTheme, useIsPosterTheme } from "@/lib/theme-context"
import { expandCustomClassesByDate, useCustomPlanner } from "@/lib/custom-planner"
import { InstallPrompt } from "@/components/install-prompt"
import { AiQuickInput } from "@/components/ai-quick-input"
import { ProfileAvatar } from "@/components/profile-avatar"
import { SupportModal } from "./support-modal"
import { useSupport } from "@/lib/use-support"
import { DEFAULT_ANNOUNCEMENTS } from "@/components/announcements"

import type { TabType } from "@/lib/app-types"

interface DashboardSectionProps {
  onNavigate: (tab: TabType) => void
}

const DOCK_APPS_KEY = "edutechsrm_dock_apps"
const ALL_DOCK_APP_IDS = ["timetable", "attendance", "courses", "marks", "calendar", "mess", "gradex", "notes", "finder", "calculator", "ai", "about", "map"]

const NAV_ITEMS = [
  { id: "timetable" as const, icon: Clock3, color: "#22d3ee", label: "Timetable" },
  { id: "attendance" as const, icon: BarChart3, color: "#34d399", label: "Attendance" },
  { id: "courses" as const, icon: BookOpen, color: "#3b82f6", label: "Courses" },
  { id: "marks" as const, icon: Award, color: "#f59e0b", label: "Marks" },
  { id: "calendar" as const, icon: CalendarDays, color: "#a78bfa", label: "Calendar" },
  { id: "mess" as const, icon: Coffee, color: "#e11d48", label: "Mess Menu" },
  { id: "gradex" as const, icon: TrendingUp, color: "#fb923c", label: "GradeX" },
  { id: "notes" as const, icon: FileText, color: "#10b981", label: "Notes" },
  { id: "finder" as const, icon: IdCard, color: "#34d399", label: "Faculty Finder" },
  { id: "calculator" as const, icon: Calculator, color: "#f59e0b", label: "Calculator" },
  { id: "map" as const, icon: MapIcon, color: "#38bdf8", label: "Campus Map" },
  { id: "ai" as const, icon: Bot, color: "#a78bfa", label: "AI" },
  { id: "about" as const, icon: ClipboardCheck, color: "#f97316", label: "Assignments" },
]

function fmtLocalDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function isSameDate(a: string, b: string) {
  return a.slice(0, 10) === b.slice(0, 10)
}

function parseTimeToMinutes(value: string) {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return null
  let hours = Number(match[1])
  if (hours < 7) hours += 12
  return hours * 60 + Number(match[2])
}

function parseTimeRange(value?: string | null) {
  if (!value) return null
  const parts = value.split("-").map((part) => part.trim())
  if (parts.length !== 2) return null
  const start = parseTimeToMinutes(parts[0])
  const end = parseTimeToMinutes(parts[1])
  if (start === null || end === null) return null
  return { start, end, label: `${parts[0]} - ${parts[1]}` }
}

function StatNumber({ value, color }: { value: number; color: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!ref.current) return
    const obj = { val: 0 }
    gsap.to(obj, {
      val: value,
      duration: 1,
      ease: "power3.out",
      onUpdate: () => {
        if (ref.current) ref.current.textContent = Math.round(obj.val).toString()
      },
    })
  }, [value])

  return <span ref={ref} className="tabular-nums" style={{ color }}>0</span>
}

function DockItem({ item, info, onNavigate }: {
  item: typeof NAV_ITEMS[number]
  info: { label: string; color: string } | null
  onNavigate: (tab: TabType) => void
}) {
  return (
    <button
      onClick={() => onNavigate(item.id)}
      className="relative flex flex-col items-center gap-0.5 px-2.5 sm:px-3 py-2 rounded-2xl active:scale-95 select-none hover:bg-white/[0.02] transition-colors duration-200"
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center transition-transform duration-200 hover:scale-110 hover:-translate-y-0.5 bg-zinc-900/60 ring-1 ring-white/5">
        <item.icon className="w-[18px] h-[18px] sm:w-[20px] sm:h-[20px]" style={{ color: item.color }} />
        {info && (
          <div
            className="absolute -top-1 -right-1 px-1.5 py-[1px] rounded-full text-[7px] font-bold leading-tight"
            style={{
              background: info.color,
              color: "#0a0e14",
              boxShadow: `0 0 8px ${info.color}60`,
            }}
          >
            {info.label}
          </div>
        )}
      </div>
      <span className="text-[9px] sm:text-[10px] font-semibold tracking-tight leading-tight text-zinc-400">
        {item.label}
      </span>
    </button>
  )
}

let _splashShown = false

export function DashboardSection({ onNavigate }: DashboardSectionProps) {
  const auth = useAuth() as any
  const { user, attendance, marks, timetable, calendar, dateToDoMap, isLoading, refreshData, lastSyncTime, courses, token } = auth
  const { portalData } = useStudentPortal()
  const { theme } = useTheme()
  const isPoster = useIsPosterTheme()
  const { customClasses, assignments, updateAssignment } = useCustomPlanner()
  const [now, setNow] = useState(() => new Date())
  const [showSplash, setShowSplash] = useState(() => {
    if (_splashShown) return false
    _splashShown = true
    return true
  })
  const [dockApps, setDockApps] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(DOCK_APPS_KEY)
      return stored ? JSON.parse(stored) : ["timetable", "attendance", "courses", "marks", "finder", "calculator"]
    } catch { return ["timetable", "attendance", "courses", "marks", "finder", "calculator"] }
  })
  const [showDockCustomize, setShowDockCustomize] = useState(false)
  const [isDesktop, setIsDesktop] = useState(false)
  const { isSupportOpen, handleSupportClick, closeSupport } = useSupport()

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)")
    setIsDesktop(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  useEffect(() => {
    try { localStorage.setItem(DOCK_APPS_KEY, JSON.stringify(dockApps)) } catch {}
  }, [dockApps])

  useEffect(() => {
    if (!showDockCustomize) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowDockCustomize(false) }
    window.addEventListener("keydown", onKey)
    const onClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node
      const popover = document.getElementById("dock-customize-popover")
      const trigger = document.getElementById("dock-customize-trigger")
      if (popover && !popover.contains(target) && trigger && !trigger.contains(target)) {
        setShowDockCustomize(false)
      }
    }
    document.addEventListener("mousedown", onClick)
    document.addEventListener("touchstart", onClick)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("touchstart", onClick)
    }
  }, [showDockCustomize])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1_000)
    return () => window.clearInterval(timer)
  }, [])

  const containerRef = useRef<HTMLDivElement>(null)
  const splashRef = useRef<HTMLDivElement>(null)
  const greetingLineRef = useRef<HTMLDivElement>(null)
  const nameLineRef = useRef<HTMLDivElement>(null)
  const shimmerRef = useRef<HTMLDivElement>(null)

  const headerRef = useRef<HTMLDivElement>(null)
  const statsRef = useRef<HTMLDivElement>(null)
  const dockRef = useRef<HTMLDivElement>(null)
  const alertRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline()

      if (greetingLineRef.current && nameLineRef.current && shimmerRef.current && splashRef.current) {
        tl.from(greetingLineRef.current, { y: 24, opacity: 0, duration: 0.45, ease: "power3.out" })
        tl.from(nameLineRef.current, { y: 20, opacity: 0, duration: 0.35, ease: "power3.out" }, "-=0.1")
        tl.from(shimmerRef.current, { y: 20, opacity: 0, duration: 0.4, ease: "power3.out" }, "+=0.2")
        tl.to({}, { duration: 0.6 })
        tl.to(greetingLineRef.current, { y: -10, opacity: 0, duration: 0.3, ease: "power2.in" }, "+=0")
        tl.to(nameLineRef.current, { y: -10, opacity: 0, duration: 0.3, ease: "power2.in" }, "-=0.2")
        tl.to(shimmerRef.current, { y: -10, opacity: 0, duration: 0.25, ease: "power2.in" }, "-=0.2")
        tl.to(splashRef.current, { opacity: 0, duration: 0.45, ease: "power2.inOut", onComplete: () => setShowSplash(false) }, "-=0.1")
      }

      const dtl = gsap.timeline({ defaults: { ease: "power3.out" } })
      dtl.from(headerRef.current, { y: -12, opacity: 0, duration: 0.35 })
      dtl.from(statsRef.current, { y: 20, opacity: 0, duration: 0.5 }, "-=0.1")
      dtl.from(dockRef.current, { y: 20, opacity: 0, duration: 0.45 }, "-=0.2")
      dtl.from(alertRef.current, { y: 20, opacity: 0, duration: 0.4 }, "-=0.15")
      dtl.from(profileRef.current, { y: 16, opacity: 0, duration: 0.35 }, "-=0.1")
      dtl.from(bottomRef.current, { y: 12, opacity: 0, duration: 0.35 }, "-=0.05")
    }, containerRef)
    return () => ctx.revert()
  }, [])

  const todayStr = fmtLocalDateKey(now)
  const nextExam = (portalData?.examTimetable || [])
    .filter((exam: any) => exam.scheduled && exam.examDate && exam.examDate >= todayStr)
    .sort((a: any, b: any) => a.examDate.localeCompare(b.examDate))[0] ?? null
  const nextExamDays = nextExam?.examDate
    ? Math.floor((new Date(`${nextExam.examDate}T00:00:00`).getTime() - new Date(`${todayStr}T00:00:00`).getTime()) / 86_400_000)
    : Infinity
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const customClassesByDate = expandCustomClassesByDate(customClasses, dateToDoMap)

  const effectiveAtt = useMemo(() => {
    if (attendance && attendance.length > 0) return attendance
    if (portalData?.attendance && portalData.attendance.length > 0) return portalData.attendance
    return []
  }, [attendance, portalData?.attendance])

  const effectiveMarks = useMemo(() => {
    if (marks && marks.length > 0) return marks
    if (portalData?.internalMarks && portalData.internalMarks.length > 0) return portalData.internalMarks
    return []
  }, [marks, portalData?.internalMarks])

  const codes = useMemo(() => {
    return [
      ...new Set([
        ...(courses as any[]).map((c: any) => c.code),
        ...effectiveAtt.map((r: any) => r.code),
        ...effectiveMarks.map((m: any) => m.code),
      ]),
    ].filter(Boolean)
  }, [courses, effectiveAtt, effectiveMarks])

  const mergedAttendance = useMemo(() => {
    const attGrouped = new Map<string, any[]>()
    effectiveAtt.forEach((r: any) => {
      const list = attGrouped.get(r.code) || []
      list.push(r)
      attGrouped.set(r.code, list)
    })
    return codes.map(code => {
      const courseEntries = (courses as any[]).filter((c: any) => c.code === code)
      const names = [...new Set(courseEntries.map((c: any) => c.name?.trim()).filter(Boolean))]
      const attEntries = attGrouped.get(code) || []
      const name = names[0] || attEntries[0]?.name || code
      if (attEntries && attEntries.length > 0 && attEntries.some((r: any) => r.total > 0)) {
        const attended = attEntries.reduce((s: number, r: any) => s + (r.attended || 0), 0)
        const total = attEntries.reduce((s: number, r: any) => s + (r.total || 0), 0)
        return { code, name, attended, total, percentage: total > 0 ? Math.round((attended / total) * 100) : 0 }
      }
      return { code, name, attended: 0, total: 0, percentage: 0 }
    })
  }, [codes, courses, effectiveAtt])
  const attendanceWithData = mergedAttendance.filter((item: any) => item.total > 0)
  const riskyAttendance = attendanceWithData.filter((item: any) => item.percentage > 0 && item.percentage < 75).sort((a: any, b: any) => a.percentage - b.percentage)
  const overallAttended = attendanceWithData.reduce((sum: number, item: any) => sum + (item.attended || 0), 0)
  const overallTotal = attendanceWithData.reduce((sum: number, item: any) => sum + (item.total || 0), 0)
  const averageAttendance = overallTotal > 0 ? Math.round((overallAttended / overallTotal) * 100) : 0
  const mergedMarks = useMemo(() => {
    // 1. Primary Academia marks map
    const marksByCode = new Map<string, any[]>()
    ;(marks as any[] || []).forEach((m: any) => {
      if (!m?.code) return
      const list = marksByCode.get(m.code) || []
      list.push(m)
      marksByCode.set(m.code, list)
    })

    // 2. Student Portal Scraper internal marks map
    const portalInternalByCode = new Map<string, any[]>()
    if (Array.isArray(portalData?.internalMarks)) {
      portalData.internalMarks.forEach((item: any) => {
        if (!item?.code) return
        const list = portalInternalByCode.get(item.code) || []
        list.push(item)
        portalInternalByCode.set(item.code, list)
      })
    }

    // 3. Combined unique course codes
    const allCodes = [
      ...new Set([
        ...(courses as any[] || []).map((c: any) => c.code),
        ...Array.from(marksByCode.keys()),
        ...Array.from(portalInternalByCode.keys()),
        ...(portalData?.attendance || []).map((a: any) => a.code),
        ...(portalData?.unifiedSubjects || []).map((u: any) => u.code),
      ]),
    ].filter(Boolean)

    return allCodes.map((code) => {
      const courseEntries = (courses as any[] || []).filter((c: any) => c.code === code)
      const names = [...new Set(courseEntries.map((c: any) => c.name?.trim()).filter(Boolean))]
      const marksEntries = marksByCode.get(code) || []
      const portalEntries = portalInternalByCode.get(code) || []
      const unified = (portalData?.unifiedSubjects || []).find((u: any) => u.code === code)
      const name =
        names[0] ||
        unified?.name ||
        portalEntries[0]?.name ||
        marksEntries[0]?.name ||
        code

      // Case A: Primary Academia marks exist
      if (marksEntries.length > 0) {
        const total = marksEntries.reduce((s: number, m: any) => s + (parseFloat(m.total) || 0), 0)
        const maxTotal = marksEntries.reduce((s: number, m: any) => s + (parseFloat(m.maxTotal) || 0), 0)
        return { code, name, total, maxTotal }
      }

      // Case B: Portal internal marks exist
      if (portalEntries.length > 0) {
        const tests = portalEntries.map((p: any) => {
          const scoredNum = typeof p.markObtained === "number" ? p.markObtained : parseFloat(String(p.rawMarkText || "0"))
          const validNum = !isNaN(scoredNum) ? scoredNum : 0
          const maxNum = typeof p.maxMark === "number" && p.maxMark > 0 ? p.maxMark : 50
          return { scored: validNum, max: maxNum }
        })
        const total = tests.reduce((s: number, t: any) => s + t.scored, 0)
        const maxTotal = tests.reduce((s: number, t: any) => s + t.max, 0)
        return { code, name, total, maxTotal }
      }

      return { code, name, total: 0, maxTotal: 0 }
    })
  }, [courses, marks, portalData?.internalMarks, portalData?.attendance, portalData?.unifiedSubjects])

  const totalMarks = mergedMarks.reduce((sum: number, item: any) => sum + (item.total || 0), 0)
  const maxMarks = mergedMarks.reduce((sum: number, item: any) => sum + (item.maxTotal || 0), 0)
  const marksPercent = maxMarks > 0 ? Math.round((totalMarks / maxMarks) * 100) : 0
  const lowMarks = mergedMarks
    .map((item: any) => ({
      ...item,
      percentage: item.maxTotal > 0 ? Math.round(((item.total || 0) / item.maxTotal) * 100) : 0,
    }))
    .filter((item: any) => item.maxTotal > 0 && item.percentage < 60)
    .sort((a: any, b: any) => a.percentage - b.percentage)

  const mergedClasses = [
    ...timetable,
    ...Object.values(customClassesByDate).flat().map((item) => ({
      ...item,
      time: `${item.startTime} - ${item.endTime}`,
      custom: true,
    })),
  ] as any[]
  const todaysClasses = mergedClasses
    .filter((slot) => slot.date && isSameDate(slot.date, todayStr))
    .sort((a, b) => (parseTimeRange(a.time)?.start ?? 0) - (parseTimeRange(b.time)?.start ?? 0))
  const currentClass = todaysClasses.find((slot) => {
    const range = parseTimeRange(slot.time)
    return range ? nowMinutes >= range.start && nowMinutes < range.end : false
  })
  const nextClass = [...mergedClasses]
    .filter((slot) => slot.date && slot.time)
    .map((slot) => {
      const range = parseTimeRange(slot.time)
      return { ...slot, startMin: range?.start ?? 0, endMin: range?.end ?? 0 }
    })
    .filter((slot) => {
      if (slot.date < todayStr) return false
      if (slot.date === todayStr && slot.endMin <= nowMinutes) return false
      return true
    })
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date)
      return a.startMin - b.startMin
    })[0] ?? null
  const todayEvents = (calendar || []).filter((event: any) => event.date === todayStr)
  const todayHoliday = todayEvents.find((event: any) => event.type === "holiday")
  const isWeekend = now.getDay() === 0 || now.getDay() === 6

  const todayDueAssignments = (assignments || []).filter((a: any) => a.status !== "done" && a.dueDate === todayStr)
  const upcomingAssignment = (assignments || [])
    .filter((a: any) => a.status !== "done" && a.dueDate >= todayStr)
    .sort((a: any, b: any) => a.dueDate.localeCompare(b.dueDate))[0] ?? null

  const pendingAssignmentCount = (assignments || []).filter((a: any) => a.status !== "done").length

  const todayDayOrder = dateToDoMap[todayStr]
  const nextCalendarEvent = (calendar || [])
    .filter((event: any) => event.date >= todayStr)
    .sort((a: any, b: any) => a.date.localeCompare(b.date))[0] ?? null
  const nextEvent = (() => {
    if (!nextCalendarEvent && !upcomingAssignment) return null
    if (!nextCalendarEvent) return { title: upcomingAssignment.title, date: upcomingAssignment.dueDate, type: "assignment", id: upcomingAssignment.id }
    if (!upcomingAssignment) return { title: nextCalendarEvent.title, date: nextCalendarEvent.date, type: nextCalendarEvent.type, id: nextCalendarEvent.id }
    return nextCalendarEvent.date <= upcomingAssignment.dueDate
      ? { title: nextCalendarEvent.title, date: nextCalendarEvent.date, type: nextCalendarEvent.type, id: nextCalendarEvent.id }
      : { title: upcomingAssignment.title, date: upcomingAssignment.dueDate, type: "assignment", id: upcomingAssignment.id }
  })()
  const nextEventDate = nextEvent ? new Date(nextEvent.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : ""
  const nextEventDayOrder = nextEvent ? dateToDoMap[nextEvent.date] : null
  const stripLabel = nextEvent
    ? `Next event: ${nextEvent.title} - ${nextEventDate}${nextEventDayOrder ? ` - DO ${nextEventDayOrder}` : ""}`
    : todayDayOrder
      ? `Day Order: ${todayDayOrder}`
      : null

  const timeDetails = useMemo(() => {
    const hour = now.getHours()
    if (hour >= 5 && hour < 12) {
      return {
        greeting: "Good morning",
        kicker: "MORNING BRIEFING",
        icon: Sun,
        color: "#f59e0b",
      }
    }
    if (hour >= 12 && hour < 17) {
      return {
        greeting: "Good afternoon",
        kicker: "MIDDAY SESSION",
        icon: SunMedium,
        color: "#0284c7",
      }
    }
    if (hour >= 17 && hour < 21) {
      return {
        greeting: "Good evening",
        kicker: "TWILIGHT BRIEFING",
        icon: Sunset,
        color: "#ea580c",
      }
    }
    return {
      greeting: "Good night",
      kicker: "STARRY NIGHTFALL",
      icon: Moon,
      color: "#9333ea",
    }
  }, [now])

  const cachedName = useMemo(() => {
    try {
      const raw = localStorage.getItem("edutechsrm_auth_cache_v1")
      if (raw) {
        const parsed = JSON.parse(raw)
        return parsed?.user?.name || null
      }
    } catch {}
    return null
  }, [])

  const greeting = timeDetails.greeting
  const fullName = user?.name ? user.name.trim() : cachedName ? cachedName.trim() : "Student"

  const timeParts = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true,
  }).formatToParts(now)
  const currentTime = `${timeParts.find(p => p.type === "hour")?.value}:${timeParts.find(p => p.type === "minute")?.value}`
  const seconds = timeParts.find(p => p.type === "second")?.value ?? "00"
  const dayPeriod = timeParts.find(p => p.type === "dayPeriod")?.value?.toUpperCase() ?? ""

  const nextClassCountdown = (() => {
    if (currentClass || !nextClass || nextClass.date !== todayStr) return null
    const range = parseTimeRange(nextClass.time)
    if (!range) return null
    const diff = range.start - nowMinutes
    if (diff <= 0) return null
    return { hours: Math.floor(diff / 60), minutes: diff % 60 }
  })()

  const classesEnded = todaysClasses.length > 0 && todaysClasses.every(c => {
    const r = parseTimeRange(c.time)
    return r && nowMinutes >= r.end
  })

  const briefingText = (() => {
    if (currentClass) return `${currentClass.code} is live right now`
    if (isWeekend) return "Weekend mode \u2014 time to recharge"
    if (todaysClasses.length > 0) {
      const practicalCount = todaysClasses.filter(c => /practical|lab/i.test(`${c.type || ""} ${c.name || ""}`)).length
      const suffix = practicalCount > 0 ? ` (${practicalCount} lab${practicalCount > 1 ? 's' : ''})` : ""
      return `Today you have ${todaysClasses.length} class${todaysClasses.length > 1 ? 'es' : ''}${suffix}`
    }
    if (todayHoliday) return `It's a holiday \u2014 ${todayEvents[0]?.title || "enjoy your day"}`
    if (classesEnded) return "Classes finished for today"
    if (nextClass && nextClass.date === todayStr) return `Next class: ${nextClass.code} at ${nextClass.time?.split(" - ")[0] || nextClass.date}`
    return "No classes today"
  })()

  const dockInfo: Record<string, { label: string; color: string } | null> = {
    timetable: currentClass ? { label: "LIVE", color: "#22d3ee" } : todaysClasses.length > 0 ? { label: `${todaysClasses.length}`, color: "#22d3ee" } : null,
    attendance: riskyAttendance.length > 0 ? { label: `${riskyAttendance.length}`, color: "#f43f5e" } : null,
    courses: courses?.length ? { label: `${courses.length}`, color: "#60a5fa" } : null,
    marks: lowMarks.length > 0 ? { label: `${lowMarks.length} at risk`, color: "#f43f5e" } : marksPercent ? { label: `${marksPercent}%`, color: "#34d399" } : null,
    calendar: todayHoliday ? { label: "H", color: "#34d399" } : todayEvents.length > 0 ? { label: `${todayEvents.length}`, color: "#a78bfa" } : null,
    gradex: null,
    notes: null,
    mess: null,
    about: pendingAssignmentCount > 0 ? { label: `${pendingAssignmentCount}`, color: "#f97316" } : null,
  }

  const topAlert = (() => {
    if (currentClass) return {
      icon: Sparkles, color: "#3b82f6", bg: "rgba(59,130,246,0.08)", border: "rgba(59,130,246,0.2)",
      title: `${currentClass.code} is live now`,
      detail: `Runs till ${parseTimeRange(currentClass.time)?.label?.split(" - ")[1] || currentClass.time}`,
      tab: "timetable" as TabType,
    }
    if (todayDueAssignments.length > 0) return {
      icon: ClipboardCheck, color: "#f97316", bg: "rgba(249,115,22,0.08)", border: "rgba(249,115,22,0.2)",
      title: `${todayDueAssignments.length} assignment${todayDueAssignments.length > 1 ? 's' : ''} due today`,
      detail: `${todayDueAssignments[0]?.title}${todayDueAssignments[0]?.course ? ` (${todayDueAssignments[0].course})` : ""}`,
      tab: "about" as TabType,
      assignment: todayDueAssignments[0],
    }
    if (riskyAttendance.length > 0) return {
      icon: AlertTriangle, color: "#f43f5e", bg: "rgba(244,63,94,0.08)", border: "rgba(244,63,94,0.2)",
      title: `${riskyAttendance.length} subject${riskyAttendance.length > 1 ? 's' : ''} below 75%`,
      detail: `${riskyAttendance[0]?.code} at ${riskyAttendance[0]?.percentage}% \u2014 needs attention`,
      tab: "attendance" as TabType,
    }
    if (nextClassCountdown) return {
      icon: Clock3, color: "#fbbf24", bg: "rgba(251,191,36,0.08)", border: "rgba(251,191,36,0.2)",
      title: `Next class in ${nextClassCountdown.hours}h ${nextClassCountdown.minutes}m`,
      detail: `${nextClass?.code} starts at ${nextClass?.time?.split(" - ")[0]}`,
      tab: "timetable" as TabType,
    }
    if (todaysClasses.length === 0 && todayHoliday) return {
      icon: CheckCircle2, color: "#34d399", bg: "rgba(52,211,153,0.08)", border: "rgba(52,211,153,0.2)",
      title: "It's a holiday!",
      detail: todayEvents[0]?.title || "No classes scheduled",
      tab: "calendar" as TabType,
    }
    return null
  })()

  return (
    <div ref={containerRef} className="min-h-full pt-[3.75rem] pb-20 px-3 sm:px-4 lg:px-8 lg:pb-8 w-full">
      {showSplash && (
        <div
          className={`fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 transition-colors ${
            isPoster ? "bg-[#f7f5f0]/98 text-[#111111]" : "bg-zinc-950/98 text-zinc-100"
          }`}
          style={{ willChange: "opacity" }}
          ref={splashRef}
        >
          <div className="flex flex-col items-center justify-center gap-3 text-center max-w-2xl w-full px-4">
            {/* Professional Art Kicker Badge */}
            <div
              ref={greetingLineRef}
              className="flex flex-col items-center gap-2"
              style={{ willChange: "transform, opacity" }}
            >
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold tracking-widest uppercase border ${
                  isPoster
                    ? "bg-white border-2 border-[#111111] text-[#111111] shadow-[2px_2px_0px_#111111]"
                    : "bg-white/5 border-white/10 text-zinc-300 backdrop-blur-md"
                }`}
              >
                <timeDetails.icon className="w-4 h-4 animate-pulse" style={{ color: timeDetails.color }} />
                <span>{timeDetails.kicker}</span>
              </div>
              <h1 className={`text-4xl sm:text-5xl font-display font-black tracking-tight ${
                isPoster ? "text-[#111111]" : "text-zinc-100"
              }`}>
                {timeDetails.greeting}
              </h1>
            </div>

            {/* Full Name with graceful multi-line wrapping */}
            <div
              ref={nameLineRef}
              className="w-full flex justify-center px-2"
              style={{ willChange: "transform, opacity" }}
            >
              <span
                className={`font-display font-black tracking-tight text-center break-words whitespace-normal leading-[1.12] max-w-xl ${
                  isPoster
                    ? "text-[#111111]"
                    : "text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400"
                }`}
                style={{
                  fontSize: fullName.length > 25
                    ? "clamp(1.5rem, 5vw, 2.25rem)"
                    : fullName.length > 15
                    ? "clamp(1.85rem, 6vw, 2.85rem)"
                    : "clamp(2.25rem, 7vw, 3.5rem)",
                }}
              >
                {fullName}
              </span>
            </div>
          </div>

          <div
            ref={shimmerRef}
            className={`mt-6 px-5 py-2.5 rounded-2xl border ${
              isPoster
                ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] text-[#111111]"
                : "border-emerald-500/20 bg-emerald-500/10 text-zinc-400"
            }`}
            style={{ willChange: "transform, opacity" }}
          >
            <p className={`text-sm sm:text-base font-bold tracking-wide ${
              isPoster ? "text-[#111111]" : "text-zinc-300"
            }`}>
              {briefingText}
            </p>
          </div>
        </div>
      )}

      <InstallPrompt />
      <div className="flex flex-col gap-8">
        <div ref={headerRef} className="hidden" />

        <div className={`border-b pb-4 ${isPoster ? "border-[#111111]/15" : "border-white/[0.04]"}`}>
          {/* Professional greeting banner & full student name */}
          <div className="mt-1 mb-4 flex items-center justify-center md:justify-start gap-2.5 flex-wrap">
            <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-bold tracking-wider uppercase border ${
              isPoster
                ? "bg-white border-2 border-[#111111] text-[#111111] shadow-[2px_2px_0px_#111111]"
                : "bg-zinc-900/90 border border-white/10 text-zinc-200 shadow-sm backdrop-blur-md"
            }`}>
              <timeDetails.icon className="w-3.5 h-3.5 shrink-0" style={{ color: timeDetails.color }} />
              <span>{timeDetails.greeting}</span>
            </div>
            <h2 className={`text-base sm:text-xl font-display font-black tracking-tight break-words whitespace-normal leading-tight max-w-full md:max-w-2xl text-center md:text-left ${
              isPoster ? "text-[#111111]" : "text-zinc-100"
            }`}>
              {fullName}
            </h2>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div className="dashboard-clock relative text-center md:text-left w-full md:w-auto">
              <div className="absolute top-0 right-0 flex items-center gap-1.5 lg:hidden">
                <button
                  onClick={() => {
                    try { localStorage.setItem("edutechsrm_open_theme", "1") } catch {}
                    onNavigate("settings")
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all text-[10px] font-semibold ${
                    isPoster
                      ? "border-2 border-[#111111] bg-white text-[#111111] shadow-[2px_2px_0px_#111111]"
                      : "ring-1 ring-white/10 text-zinc-500 hover:text-zinc-300 hover:bg-white/5"
                  }`}
                >
                  <Palette className="w-3 h-3" />
                  Themes
                </button>
              </div>
              <h1
                className={`text-[5.5rem] sm:text-8xl font-bold tracking-tight md:mt-0 tabular-nums select-none ${
                  isPoster
                    ? "text-[#111111]"
                    : "text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-100 to-zinc-400"
                }`}
                style={{
                  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  letterSpacing: "-0.035em",
                  lineHeight: 0.95,
                }}
              >
                {currentTime}
                <span
                  className={`text-3xl sm:text-4xl ml-3 sm:ml-4 font-semibold tabular-nums ${
                    isPoster ? "text-zinc-500" : "text-zinc-500"
                  }`}
                  style={{ letterSpacing: "-0.02em" }}
                >
                  : {seconds}
                </span>
                <span
                  className={`text-base sm:text-lg ml-2.5 sm:ml-3 font-bold tracking-wider uppercase ${
                    isPoster ? "text-zinc-600" : "text-zinc-400"
                  }`}
                >
                  {dayPeriod}
                </span>
              </h1>
              <div className="mt-1 md:mt-3 flex flex-wrap items-center justify-center md:justify-start gap-2">
                <p className={`text-xs font-semibold uppercase tracking-[0.15em] ${isPoster ? "text-zinc-700 font-mono font-bold" : "text-zinc-500"}`}>
                  {now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </p>
                {isPoster && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#111111] bg-emerald-400/15 px-2 py-0.5 font-mono text-[9px] font-bold text-emerald-800 uppercase tracking-widest">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    LIVE SYNC
                  </span>
                )}
              </div>
            </div>

            {nextExam && nextExamDays <= 7 && (
              <button
                onClick={() => onNavigate("exams")}
                className="group flex w-full items-center gap-2.5 rounded-2xl border px-4 py-3 text-left transition-all active:scale-[0.98] md:hidden"
                style={{
                  background: isPoster ? "#ffffff" : "var(--card-bg, rgba(24,24,27,0.7))",
                  borderColor: isPoster ? "#111111" : "rgba(244,63,94,0.22)",
                  boxShadow: isPoster ? "3px 3px 0px #111111" : undefined,
                  WebkitTapHighlightColor: "transparent",
                }}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: isPoster ? "#fff1f2" : "rgba(251,113,133,0.12)" }}>
                  <CalendarDays className="h-3.5 w-3.5" style={{ color: isPoster ? "#be123c" : "#fb7185" }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: isPoster ? "#be123c" : "#fb7185" }}>Next end-sem exam · {new Date(`${nextExam.examDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</p>
                  <p className="truncate text-sm font-semibold leading-snug" style={{ color: isPoster ? "#111111" : "var(--text-primary, #f4f4f5)" }}>{nextExam.code} · {nextExam.name}</p>
                </div>
                <ChevronRight className="-mr-1 h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" style={{ color: isPoster ? "#111111" : "#71717a" }} />
              </button>
            )}

            <div ref={statsRef} className="flex gap-4 self-center md:self-auto md:justify-end">
            <button
              onClick={() => onNavigate("attendance")}
              className={`dashboard-stat-card rounded-2xl px-5 py-3.5 min-w-[170px] relative overflow-hidden group text-center transition-all active:scale-[0.97] cursor-pointer ${
                isPoster
                  ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-zinc-50"
                  : "bg-zinc-900/60 ring-1 ring-white/5 hover:bg-zinc-900/80"
              }`}
            >
              <div className={`text-[10px] font-bold mb-1.5 uppercase tracking-[0.15em] flex items-center justify-center gap-2 ${
                isPoster ? "text-zinc-600" : "text-zinc-500"
              }`}>
                <span className={averageAttendance >= 75 ? (isPoster ? "text-emerald-700" : "text-emerald-500/50") : (isPoster ? "text-rose-700" : "text-rose-500/50")}>✦</span>
                Attendance
              </div>
              <div className={`text-3xl font-display font-black tracking-tighter flex items-baseline justify-center gap-1 ${
                isPoster ? "text-[#111111]" : "text-zinc-100"
              }`}>
                {overallTotal > 0 ? (
                  <>
                    <StatNumber value={averageAttendance} color={averageAttendance >= 75 ? (isPoster ? "#047857" : "#34d399") : (isPoster ? "#b91c1c" : "#f43f5e")} />
                    <span className={`text-lg ${isPoster ? "text-emerald-700 font-bold" : "text-emerald-500"}`}>%</span>
                  </>
                ) : (
                  <span className="text-2xl text-zinc-500">-</span>
                )}
              </div>
              {overallTotal > 0 ? (
                <p className={`text-[11px] mt-1 font-mono font-bold ${isPoster ? "text-zinc-600" : "text-zinc-400"}`}>
                  {overallAttended} / {overallTotal} attended
                </p>
              ) : riskyAttendance.length > 0 ? (
                <p className={`text-[10px] mt-1.5 font-semibold ${isPoster ? "text-rose-700 font-bold" : "text-rose-400"}`}>{riskyAttendance.length} at risk</p>
              ) : null}
            </button>

            <button
              onClick={() => onNavigate("marks")}
              className={`dashboard-stat-card rounded-2xl px-5 py-3.5 min-w-[170px] relative overflow-hidden group text-center transition-all active:scale-[0.97] cursor-pointer ${
                isPoster
                  ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-zinc-50"
                  : "bg-zinc-900/60 ring-1 ring-white/5 hover:bg-zinc-900/80"
              }`}
            >
              <div className={`text-[10px] font-bold mb-1.5 uppercase tracking-[0.15em] flex items-center justify-center gap-2 ${
                isPoster ? "text-zinc-600" : "text-zinc-500"
              }`}>
                <span className={marksPercent >= 60 ? (isPoster ? "text-emerald-700" : "text-emerald-500/50") : marksPercent >= 40 ? (isPoster ? "text-amber-700" : "text-amber-500/50") : (isPoster ? "text-rose-700" : "text-rose-500/50")}>✦</span>
                Marks
              </div>
              <div className={`text-3xl font-display font-black tracking-tighter flex items-baseline justify-center gap-1 ${
                isPoster ? "text-[#111111]" : "text-zinc-100"
              }`}>
                {maxMarks > 0 ? (
                  <>
                    <StatNumber value={marksPercent} color={marksPercent >= 60 ? (isPoster ? "#047857" : "#34d399") : marksPercent >= 40 ? (isPoster ? "#b45309" : "#fbbf24") : (isPoster ? "#b91c1c" : "#f43f5e")} />
                    <span className={`text-lg ${isPoster ? "text-emerald-700 font-bold" : "text-emerald-500"}`}>%</span>
                  </>
                ) : (
                  <span className="text-2xl text-zinc-500">-</span>
                )}
              </div>
              {maxMarks > 0 ? (
                <p className={`text-[11px] mt-1 font-mono font-bold ${isPoster ? "text-zinc-700" : "text-zinc-400"}`}>
                  {totalMarks.toFixed(1)} / {maxMarks}
                </p>
              ) : lowMarks.length > 0 ? (
                <p className={`text-[10px] mt-1.5 font-semibold ${isPoster ? "text-rose-700 font-bold" : "text-rose-400"}`}>{lowMarks.length} below 60%</p>
              ) : null}
            </button>
            </div>
          </div>

          {stripLabel && (
            <div className="flex justify-center w-full mt-8 mb-3">
              <div className={`flex items-center gap-2 rounded-xl px-3 py-1.5 transition-all ${
                isPoster
                  ? "bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111]"
                  : "bg-zinc-900/60 ring-1 ring-white/5"
              }`}>
                <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                  isPoster
                    ? "bg-[#f7f5f0] border border-[#111111]"
                    : "ring-1 ring-white/5 bg-zinc-800/50"
                }`}>
                  <CalendarDays className={`w-3 h-3 ${isPoster ? "text-[#111111]" : "text-violet-400"}`} />
                </div>
                <span className={`text-[11px] font-semibold ${isPoster ? "text-[#111111]" : "text-zinc-300"}`}>{stripLabel}</span>
              </div>
            </div>
          )}

          {nextExam && nextExamDays <= 7 && (
            <div className="hidden w-full justify-center md:flex">
              <button
                onClick={() => onNavigate("exams")}
                className={`group flex w-full max-w-5xl items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all duration-200 active:scale-[0.99] ${
                  isPoster ? "border-2 border-[#111111] bg-white shadow-[3px_3px_0px_#111111]" : "hover:bg-rose-500/[0.08]"
                }`}
                style={{
                  background: isPoster ? "#ffffff" : "var(--card-bg, rgba(24,24,27,0.7))",
                  borderColor: isPoster ? "#111111" : "rgba(244,63,94,0.22)",
                  WebkitTapHighlightColor: "transparent",
                }}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: isPoster ? "#fff1f2" : "rgba(251,113,133,0.12)" }}>
                  <CalendarDays className="h-4 w-4" style={{ color: isPoster ? "#be123c" : "#fb7185" }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: isPoster ? "#be123c" : "#fb7185" }}>Next end-sem exam · {new Date(`${nextExam.examDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</p>
                  <p className="truncate text-sm font-semibold leading-snug" style={{ color: isPoster ? "#111111" : "var(--text-primary, #f4f4f5)" }}>{nextExam.code} · {nextExam.name}</p>
                </div>
                <ChevronRight className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" style={{ color: isPoster ? "#111111" : "#71717a" }} />
              </button>
            </div>
          )}
        </div>

        <div className="-mt-6 md:mx-auto md:w-full md:max-w-5xl">
          <AiQuickInput onNavigate={onNavigate} />
        </div>

        <div ref={dockRef} className="flex justify-center relative">
          <div className={`flex flex-nowrap items-center gap-1 sm:gap-1.5 px-4 py-2.5 rounded-3xl overflow-x-auto w-full scrollbar-thin justify-start sm:justify-center transition-all ${
            isPoster
              ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111]"
              : "bg-zinc-900/60 ring-1 ring-white/5"
          }`}>
            {(isDesktop ? NAV_ITEMS : NAV_ITEMS.filter((item) => dockApps.includes(item.id))).map((item) => (
              <DockItem key={item.id} item={item} info={dockInfo[item.id]} onNavigate={onNavigate} />
            ))}
            {!isDesktop && <button id="dock-customize-trigger" onClick={() => setShowDockCustomize(true)}
              className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center hover:bg-white/[0.04] active:scale-95 transition-all"
              style={{ WebkitTapHighlightColor: "transparent" }}>
              <Pencil className={`w-3.5 h-3.5 ${isPoster ? "text-[#111111]" : "text-zinc-500"}`} />
            </button>}
          </div>
          {showDockCustomize && (
              <div id="dock-customize-popover" className={`absolute bottom-full mb-3 left-1/2 -translate-x-1/2 z-50 w-72 p-4 rounded-2xl ${
                isPoster
                  ? "bg-white border-2 border-[#111111] shadow-[4px_4px_0px_#111111] text-[#111111]"
                  : "bg-zinc-900 ring-1 ring-white/10 shadow-2xl"
              }`}>
                <p className={`text-[10px] font-bold uppercase tracking-widest mb-3 ${isPoster ? "text-[#555555]" : "text-zinc-500"}`}>Dock Apps</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {ALL_DOCK_APP_IDS.map((id) => {
                    const navItem = NAV_ITEMS.find((n) => n.id === id)!
                    const enabled = dockApps.includes(id)
                    return (
                      <button key={id} onClick={() => {
                        setDockApps((prev) => enabled ? prev.filter((p) => p !== id) : [...prev, id])
                      }}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-xl transition-all ${
                          enabled
                            ? isPoster ? "bg-[#f7f5f0] border border-[#111111]" : "bg-white/[0.04]"
                            : isPoster ? "hover:bg-[#faf9f5]" : "hover:bg-white/[0.02]"
                        }`}
                        style={{ WebkitTapHighlightColor: "transparent" }}>
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 relative ${
                          isPoster
                            ? (enabled ? "bg-white border border-[#111111]" : "bg-zinc-100 border border-zinc-300")
                            : (enabled ? "bg-zinc-800/60 ring-1 ring-white/10" : "bg-zinc-800/30 ring-1 ring-white/5")
                        }`}>
                          <navItem.icon className="w-4 h-4" style={{ color: enabled ? navItem.color : "#52525b" }} />
                          {enabled && <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-500 flex items-center justify-center ring-2 ${isPoster ? "ring-white" : "ring-zinc-900"}`}><CheckCircle2 className="w-1.5 h-1.5 text-zinc-950" /></div>}
                        </div>
                        <span className={`text-[10px] font-semibold ${
                          enabled
                            ? isPoster ? "text-[#111111] font-bold" : "text-zinc-300"
                            : isPoster ? "text-[#777777]" : "text-zinc-600"
                        }`}>{navItem.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
          )}
        </div>

        <div ref={alertRef}>
          {topAlert ? (
            topAlert.assignment ? (
              <div className={`w-full rounded-3xl p-6 flex items-center gap-4 ${
                isPoster ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111]" : "bg-zinc-900/60 ring-1 ring-white/5"
              }`}
                style={!isPoster ? { background: topAlert.bg } : undefined}>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isPoster ? "bg-[#f7f5f0] border border-[#111111]" : "ring-1 ring-white/5 bg-zinc-800/50"
                }`}>
                  <topAlert.icon className="w-4 h-4" style={{ color: isPoster ? "#111111" : topAlert.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold leading-snug" style={{ color: isPoster ? "#111111" : topAlert.color }}>{topAlert.title}</p>
                  <p className={`text-[11px] mt-0.5 ${isPoster ? "text-[#555555]" : "text-zinc-400"}`}>{topAlert.detail}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <button onClick={(e) => { e.stopPropagation(); updateAssignment(topAlert.assignment.id, { status: "in_progress" }) }}
                      className="text-[9px] font-bold uppercase tracking-widest px-2.5 py-1.5 rounded-lg ring-1 text-cyan-400 bg-cyan-500/10 border-cyan-500/20 hover:opacity-80 transition-all">
                      In Progress
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); updateAssignment(topAlert.assignment.id, { status: "done" }) }}
                      className="text-[9px] font-bold uppercase tracking-widest px-2.5 py-1.5 rounded-lg ring-1 text-emerald-400 bg-emerald-500/10 border-emerald-500/20 hover:opacity-80 transition-all">
                      Done
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                onClick={() => onNavigate(topAlert.tab)}
                className={`w-full rounded-3xl p-6 flex items-center gap-4 text-left transition-all active:scale-[0.99] ${
                  isPoster ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#faf9f5]" : "bg-zinc-900/60 ring-1 ring-white/5 hover:bg-white/[0.02]"
                }`}
                style={!isPoster ? { background: topAlert.bg } : undefined}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isPoster ? "bg-[#f7f5f0] border border-[#111111]" : "ring-1 ring-white/5 bg-zinc-800/50"
                }`}>
                  <topAlert.icon className="w-4 h-4" style={{ color: isPoster ? "#111111" : topAlert.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold leading-snug" style={{ color: isPoster ? "#111111" : topAlert.color }}>{topAlert.title}</p>
                  <p className={`text-[11px] mt-0.5 ${isPoster ? "text-[#555555]" : "text-zinc-400"}`}>{topAlert.detail}</p>
                </div>
              </button>
            )
          ) : (
            <div className={`rounded-3xl p-6 flex items-center gap-4 ${
              isPoster ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111]" : "bg-zinc-900/60 ring-1 ring-white/5"
            }`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isPoster ? "bg-[#f7f5f0] border border-[#111111]" : "ring-1 ring-white/5 bg-zinc-800/50"
              }`}>
                <CheckCircle2 className={`w-4 h-4 ${isPoster ? "text-[#111111]" : "text-emerald-400"}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-bold leading-snug ${isPoster ? "text-[#111111]" : "text-emerald-400"}`}>All clear</p>
                <p className={`text-[11px] mt-0.5 ${isPoster ? "text-[#555555]" : "text-zinc-400"}`}>No alerts right now.</p>
              </div>
            </div>
          )}
        </div>

        <div ref={profileRef}>
          <div className={`rounded-3xl p-6 flex items-center gap-4 ${
            isPoster ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111]" : "bg-zinc-900/60 ring-1 ring-white/5"
          }`}>
            <div className={`w-10 h-10 rounded-xl shrink-0 overflow-hidden flex items-center justify-center ${
              isPoster ? "bg-[#f7f5f0] border border-[#111111]" : "ring-1 ring-white/5 bg-zinc-800/50"
            }`}>
              <ProfileAvatar name={user?.name} token={token} fallback={<User className={`w-4 h-4 ${isPoster ? "text-[#111111]" : "text-pink-400"}`} />} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-bold leading-snug ${isPoster ? "text-[#111111]" : "text-zinc-100"}`}>{user?.name || "Student"}</p>
              <p className={`text-[11px] mt-0.5 ${isPoster ? "text-[#555555]" : "text-zinc-400"}`}>
                {user?.program || ""}{user?.semester ? ` \u00b7 Sem ${user.semester}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onNavigate("about")}
                className={`text-[10px] font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                  isPoster
                    ? "bg-[#f7f5f0] border border-[#111111] text-[#111111] hover:bg-[#e8e5dc]"
                    : "ring-1 ring-white/10 text-zinc-400 hover:bg-white/5"
                }`}
              >
                Profile
              </button>
              <button
                onClick={() => onNavigate("feedback")}
                className={`text-[10px] font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                  isPoster
                    ? "bg-[#f7f5f0] border border-[#111111] text-[#111111] hover:bg-[#e8e5dc]"
                    : "ring-1 ring-amber-500/20 text-amber-400 hover:bg-white/5"
                }`}
              >
                Feedback
              </button>
            </div>
          </div>

          {/* Advisors section under profile card */}
          <div className={`mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5`}>
            <div className={`p-3 rounded-2xl ${isPoster ? "bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111]" : "bg-zinc-900/40 ring-1 ring-white/5"}`}>
              <p className={`text-[9px] font-bold uppercase tracking-widest ${isPoster ? "text-emerald-700 font-mono" : "text-emerald-400 font-mono"}`}>
                Faculty Advisor
              </p>
              <p className={`text-xs font-bold mt-0.5 ${isPoster ? "text-[#111111]" : "text-zinc-200"}`}>
                {(user as any)?.faculty_advisor_name || (user as any)?.["Faculty Advisor"] || "Not available"}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <a
                  href={(user as any)?.faculty_advisor_email || (user as any)?.["Faculty Advisor Email"] ? `mailto:${(user as any)?.faculty_advisor_email || (user as any)?.["Faculty Advisor Email"]}` : undefined}
                  className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${isPoster ? "text-[#111111] hover:underline" : "text-zinc-400 hover:text-white"}`}
                >
                  <Mail className="w-3 h-3 text-blue-500" />
                  <span className="truncate max-w-[130px]">{(user as any)?.faculty_advisor_email || (user as any)?.["Faculty Advisor Email"] || "Not available"}</span>
                </a>
                <a
                  href={(user as any)?.faculty_advisor_phone || (user as any)?.["Faculty Advisor Mobile"] ? `tel:${(user as any)?.faculty_advisor_phone || (user as any)?.["Faculty Advisor Mobile"]}` : undefined}
                  className={`inline-flex items-center gap-1 text-[11px] font-bold transition-colors ${isPoster ? "text-[#111111] hover:underline" : "text-emerald-400 hover:text-emerald-300"}`}
                >
                  <Phone className="w-3 h-3 text-emerald-500" />
                  <span>{(user as any)?.faculty_advisor_phone || (user as any)?.["Faculty Advisor Mobile"] || "Not available"}</span>
                </a>
              </div>
            </div>

            <div className={`p-3 rounded-2xl ${isPoster ? "bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111]" : "bg-zinc-900/40 ring-1 ring-white/5"}`}>
              <p className={`text-[9px] font-bold uppercase tracking-widest ${isPoster ? "text-violet-700 font-mono" : "text-violet-400 font-mono"}`}>
                Academic Advisor
              </p>
              <p className={`text-xs font-bold mt-0.5 ${isPoster ? "text-[#111111]" : "text-zinc-200"}`}>
                {(user as any)?.academic_advisor_name || (user as any)?.["Academic Advisor"] || "Not available"}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <a
                  href={(user as any)?.academic_advisor_email || (user as any)?.["Academic Advisor Email"] ? `mailto:${(user as any)?.academic_advisor_email || (user as any)?.["Academic Advisor Email"]}` : undefined}
                  className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors ${isPoster ? "text-[#111111] hover:underline" : "text-zinc-400 hover:text-white"}`}
                >
                  <Mail className="w-3 h-3 text-blue-500" />
                  <span className="truncate max-w-[130px]">{(user as any)?.academic_advisor_email || (user as any)?.["Academic Advisor Email"] || "Not available"}</span>
                </a>
                <a
                  href={(user as any)?.academic_advisor_phone || (user as any)?.["Academic Advisor Mobile"] ? `tel:${(user as any)?.academic_advisor_phone || (user as any)?.["Academic Advisor Mobile"]}` : undefined}
                  className={`inline-flex items-center gap-1 text-[11px] font-bold transition-colors ${isPoster ? "text-[#111111] hover:underline" : "text-emerald-400 hover:text-emerald-300"}`}
                >
                  <Phone className="w-3 h-3 text-emerald-500" />
                  <span>{(user as any)?.academic_advisor_phone || (user as any)?.["Academic Advisor Mobile"] || "Not available"}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <button onClick={handleSupportClick}
          className={`w-full rounded-3xl p-6 flex items-center gap-4 text-left transition-all active:scale-[0.99] ${
            isPoster
              ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#faf9f5]"
              : "bg-zinc-900/60 ring-1 ring-white/5 hover:bg-white/[0.02]"
          }`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isPoster
              ? "bg-[#f7f5f0] border border-[#111111]"
              : ""
          }`} style={!isPoster ? { background: "rgba(167,139,250,0.1)", border: "1px solid rgba(167,139,250,0.2)" } : undefined}>
            <Heart className="w-4 h-4" style={{ color: isPoster ? "#111111" : "#a78bfa" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold leading-snug" style={{ color: isPoster ? "#111111" : "#a78bfa" }}>Support edutechsrm</p>
            <p className={`text-[11px] mt-0.5 ${isPoster ? "text-[#555555]" : "text-zinc-400"}`}>Help cover domain & Cloudflare costs</p>
          </div>
        </button>

        <div ref={bottomRef}>
          <div className={`rounded-3xl p-6 ${
            isPoster
              ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111]"
              : "bg-zinc-900/60 ring-1 ring-white/5"
          }`}>
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isPoster
                  ? "bg-[#f7f5f0] border border-[#111111]"
                  : "ring-1 ring-white/5 bg-zinc-800/50"
              }`}>
                <Sparkles className={`w-4 h-4 ${isPoster ? "text-[#111111]" : "text-amber-400"}`} />
              </div>
              <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                <div>
                  <p className={`text-sm font-bold leading-snug ${isPoster ? "text-[#111111]" : "text-amber-400"}`}>Updates & release notes</p>
                  <p className={`text-[11px] mt-0.5 ${isPoster ? "text-[#555555]" : "text-zinc-400"}`}>Latest changes</p>
                </div>
                <button
                  onClick={() => onNavigate("updates")}
                  className={`text-[10px] font-semibold px-3 py-1.5 rounded-lg transition-colors shrink-0 ${
                    isPoster
                      ? "bg-[#f7f5f0] border border-[#111111] text-[#111111] hover:bg-[#e8e5dc]"
                      : "ring-1 ring-white/10 text-zinc-400 hover:bg-white/5"
                  }`}
                >
                  Know more
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {DEFAULT_ANNOUNCEMENTS.slice(0, 2).map((item) => {
                const tone = ({
                  bug: { color: "#f87171", bg: "rgba(248,113,113,0.08)", border: "rgba(248,113,113,0.2)" },
                  fix: { color: "#34d399", bg: "rgba(52,211,153,0.08)", border: "rgba(52,211,153,0.2)" },
                  update: { color: "#22d3ee", bg: "rgba(34,211,238,0.08)", border: "rgba(34,211,238,0.2)" },
                  info: { color: "#a78bfa", bg: "rgba(167,139,250,0.08)", border: "rgba(167,139,250,0.2)" },
                })[item.type] || { color: "#a78bfa", bg: "rgba(167,139,250,0.08)", border: "rgba(167,139,250,0.2)" }

                return (
                  <div key={item.id} className="rounded-2xl p-4" style={{ background: tone.bg, border: `1px solid ${tone.border}` }}>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: tone.bg, border: `1px solid ${tone.border}` }}>
                        <Sparkles className="w-4 h-4" style={{ color: tone.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold leading-snug" style={{ color: tone.color }}>{item.title}</p>
                        {item.body && <p className="text-[10px] mt-1.5 text-zinc-400 leading-relaxed line-clamp-2">{item.body}</p>}
                        <p className="text-[9px] mt-1.5 text-zinc-600 font-semibold">{item.date}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <SupportModal isOpen={isSupportOpen} onClose={closeSupport} />
    </div>
  )
}

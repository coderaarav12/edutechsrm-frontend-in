"use client"

import { clockLabel, planAt, planForDate } from "@/lib/today-plan"
import { AdvisorContacts } from "./advisor-contacts"
import { useEffect, useMemo, useRef, useState } from "react"
import gsap from "gsap"
import {
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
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
  Palette,
  Pencil,
  Sparkles,
  TrendingUp,
  ChevronRight,
  User,
  Mail,
  Phone,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useStudentPortal } from "@/lib/student-portal-context"
import { useIsPosterTheme } from "@/lib/theme-context"
import { expandCustomClassesByDate, useCustomPlanner } from "@/lib/custom-planner"
import { InstallPrompt } from "@/components/install-prompt"
import feedbackStyles from "./course-feedback.module.css"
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
const ALL_DOCK_APP_IDS = ["timetable", "attendance", "courses", "marks", "calendar", "mess", "gradex", "notes", "finder", "calculator", "about", "map"]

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
  { id: "about" as const, icon: ClipboardCheck, color: "#f97316", label: "Assignments" },
]

function fmtLocalDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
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
      <div className="relative grid place-items-center">
        <item.icon size={23} aria-hidden />
        {info && (
          <div
            className="absolute -top-1 -right-1 px-1.5 py-[1px] rounded-full text-[7px] font-bold leading-tight"
            style={{background:"var(--signal)",color:"var(--on-signal)"}}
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



export function DashboardSection({ onNavigate }: DashboardSectionProps) {
  const auth = useAuth() as any
  const { user, timetable, calendar, dateToDoMap, isLoading, refreshData, lastSyncTime, courses, token } = auth
  const { portalData } = useStudentPortal()
  const isPoster = useIsPosterTheme()
  const { customClasses, assignments, updateAssignment } = useCustomPlanner()
  const [now, setNow] = useState(() => new Date())
  const [dockApps, setDockApps] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(DOCK_APPS_KEY)
      return stored ? JSON.parse(stored).filter((id: string) => ALL_DOCK_APP_IDS.includes(id)) : ["timetable", "courses", "calendar", "notes", "finder", "calculator"]
    } catch { return ["timetable", "courses", "calendar", "notes", "finder", "calculator"] }
  })
  const [showDockCustomize, setShowDockCustomize] = useState(false)
  const { isSupportOpen, handleSupportClick, closeSupport } = useSupport()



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
  const headerRef = useRef<HTMLDivElement>(null)
  const statsRef = useRef<HTMLDivElement>(null)
  const dockRef = useRef<HTMLElement>(null)
  const alertRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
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
  const todayDayOrder = dateToDoMap[todayStr] || auth.timetableMetadata?.dateTodayOrder?.[todayStr]
  const todaysClasses = useMemo(()=>planForDate(timetable,todayStr,todayDayOrder,
    expandCustomClassesByDate(customClasses,dateToDoMap)[todayStr] || []
  ),[timetable,todayStr,todayDayOrder,customClasses,dateToDoMap])
  const todayEvents = (calendar || []).filter((event: any) => event.date === todayStr)
  const todayHoliday = todayEvents.find((event: any) => event.type === "holiday")

  const todayDueAssignments = (assignments || []).filter((a: any) => a.status !== "done" && a.dueDate === todayStr)
  const upcomingAssignment = (assignments || [])
    .filter((a: any) => a.status !== "done" && a.dueDate >= todayStr)
    .sort((a: any, b: any) => a.dueDate.localeCompare(b.dueDate))[0] ?? null

  const pendingAssignmentCount = (assignments || []).filter((a: any) => a.status !== "done").length

  const plan = planAt(todaysClasses,nowMinutes,todayHoliday?.title)
  const nextCalendarEvent = (calendar || [])
    .filter((event: any) => event.date > todayStr)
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
    : null

  const timeParts = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true,
  }).formatToParts(now)
  const currentTime = `${timeParts.find(p => p.type === "hour")?.value}:${timeParts.find(p => p.type === "minute")?.value}`
  const seconds = timeParts.find(p => p.type === "second")?.value ?? "00"
  const dayPeriod = timeParts.find(p => p.type === "dayPeriod")?.value?.toUpperCase() ?? ""

  const dockInfo: Record<string, { label: string; color: string } | null> = {
    timetable: plan.state==="live" ? { label: "LIVE", color: "#22d3ee" } : todaysClasses.length > 0 ? { label: `${todaysClasses.length}`, color: "#22d3ee" } : null,
    courses: courses?.length ? { label: `${courses.length}`, color: "#60a5fa" } : null,
    calendar: todaysClasses.length ? null : todayHoliday ? { label: "H", color: "#34d399" } : todayEvents.length > 0 ? { label: `${todayEvents.length}`, color: "#a78bfa" } : null,
    gradex: null,
    notes: null,
    mess: null,
    about: pendingAssignmentCount > 0 ? { label: `${pendingAssignmentCount}`, color: "#f97316" } : null,
  }

  const topAlert = (() => {
    if (todayDueAssignments.length > 0) return {
      icon: ClipboardCheck, color: "#f97316", bg: "rgba(249,115,22,0.08)", border: "rgba(249,115,22,0.2)",
      title: `${todayDueAssignments.length} assignment${todayDueAssignments.length > 1 ? 's' : ''} due today`,
      detail: `${todayDueAssignments[0]?.title}${todayDueAssignments[0]?.course ? ` (${todayDueAssignments[0].course})` : ""}`,
      tab: "about" as TabType,
      assignment: todayDueAssignments[0],
    }
    return null
  })()

  return (
    <div ref={containerRef} className="min-h-full pt-[3.75rem] pb-20 px-3 sm:px-4 lg:px-8 lg:pb-8 w-full">
      <InstallPrompt />
      <div className="flex flex-col gap-8">


        <div className={`border-b pb-4 ${isPoster ? "border-[#111111]/15" : "border-white/[0.04]"}`}>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div ref={headerRef} className="dashboard-clock relative text-center md:text-left w-full md:w-auto">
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

          </div>

          <div ref={statsRef} className="mt-5 w-full">
            <button onClick={() => onNavigate("course-feedback")} className={feedbackStyles.ticket} data-paper={isPoster}>
              <span className={feedbackStyles.stripes} aria-hidden="true"/>
              <span className={feedbackStyles.ticketText}>
                <span>SRM Academia</span>
                <strong>Submit course feedback</strong>
              </span>
              <span className={feedbackStyles.stub}><ArrowUpRight size={25} strokeWidth={2.6}/></span>
            </button>
            <p className={feedbackStyles.paused}>Marks and Attendance are temporarily disabled.</p>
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

        {plan.title && (
          <section className="today-plan" data-phase={plan.state} key={plan.state+plan.rows[0]?.start}>
            <button onClick={()=>onNavigate("timetable")}>
              <span aria-live="polite">{plan.title}<span className="sr-only"> · Open timetable</span></span>
              {!!plan.rows.length && todayDayOrder && <small>Day order {todayDayOrder}</small>}
              <ArrowUpRight size={17} aria-hidden/>
            </button>
            {plan.rows.map((lesson,index)=>{
              const live = nowMinutes>=lesson.start && nowMinutes<lesson.end
              return <div key={index} data-live={live}>
                <span>{plan.state==="morning"?clockLabel(lesson.start):live?"Now":"Up next"}</span>
                <div><strong>{lesson.name}</strong>
                  <p>{plan.state==="morning"?"Until ":clockLabel(lesson.start)+" – "}{clockLabel(lesson.end)}{lesson.room && " · "+lesson.room}</p>
                </div>
                {live && <progress aria-label="Class progress" value={nowMinutes-lesson.start} max={lesson.end-lesson.start}/>}
              </div>
            })}
          </section>
        )}

        <section ref={dockRef} className="shortcut-area relative">
          <header>
            <h2>Quick <em>access</em></h2>
            <button id="dock-customize-trigger" aria-expanded={showDockCustomize} aria-controls="dock-customize-popover" onClick={() => setShowDockCustomize(v=>!v)}>
              <Pencil size={13}/> {showDockCustomize?"Done":"Edit"}
            </button>
          </header>
          <div className="shortcut-grid" hidden={showDockCustomize}>
            {NAV_ITEMS.filter(item=>dockApps.includes(item.id)).map(item=>(
              <DockItem key={item.id} item={item} info={dockInfo[item.id]} onNavigate={onNavigate}/>
            ))}
            {!dockApps.length && <button onClick={()=>setShowDockCustomize(true)}>Add shortcuts</button>}
          </div>
          {showDockCustomize && (
              <div id="dock-customize-popover">
                <p>Choose shortcuts <span>{dockApps.length} selected</span></p>
                <div className="shortcut-options">
                  {ALL_DOCK_APP_IDS.map((id) => {
                    const navItem = NAV_ITEMS.find((n) => n.id === id)!
                    const enabled = dockApps.includes(id)
                    return (
                      <button key={id} aria-pressed={enabled} onClick={() => {
                        setDockApps((prev) => enabled ? prev.filter((p) => p !== id) : [...prev, id])
                      }}
                        className="shortcut-option">
                        <navItem.icon aria-hidden size={21} />
                        <span>{navItem.label}</span>
                        {enabled && <CheckCircle2 aria-hidden size={16} />}
                      </button>
                    )
                  })}
                </div>
              </div>
          )}
        </section>

        <div ref={alertRef}>
          {topAlert ? (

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
            <div className="quiet-alert"><CheckCircle2 size={17}/> No new alerts</div>
          )}
        </div>

        <div ref={profileRef} className="dashboard-profile">
          <div className="student-summary">
            <div className="student-photo">
              <ProfileAvatar name={user?.name} token={token} fallback={<User size={21}/>} />
            </div>
            <div className="flex-1 min-w-0">
              <strong>{user?.name || "Student"}</strong>
              <p>{[user?.program,user?.semester && "Sem "+user.semester].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="student-links">
              <button onClick={() => onNavigate("about")}>Profile <ArrowUpRight size={15}/></button>
              <button onClick={() => onNavigate("feedback")}>Feedback <ArrowUpRight size={15}/></button>
            </div>
          </div>
          <AdvisorContacts user={user} />
        </div>

        <button onClick={handleSupportClick} className="student-support">
          <span className="theme-mark"><Heart size={19}/></span>
          <span><strong>Support edutechsrm</strong><small>Help cover domain and hosting costs</small></span>
          <ChevronRight size={17}/>
        </button>

        <div ref={bottomRef} className="release-list">
          <header>
            <h2>What’s new</h2>
            <button onClick={() => onNavigate("updates")}>All updates <ArrowUpRight size={16}/></button>
          </header>
          {DEFAULT_ANNOUNCEMENTS.slice(0, 2).map(item => (
            <details key={item.id}>
              <summary><span>{item.title}</span><time>{item.date}</time></summary>
              <p>{item.body}</p>
            </details>
          ))}
        </div>
      </div>

      <SupportModal isOpen={isSupportOpen} onClose={closeSupport} />
    </div>
  )
}

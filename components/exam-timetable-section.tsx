"use client"

import { useMemo } from "react"
import { CalendarDays, CalendarClock, Clock3, DoorOpen, Layers3, MapPin, RefreshCw } from "lucide-react"
import { useStudentPortal, type ExamTimetableRow } from "@/lib/student-portal-context"
import { useIsPosterTheme } from "@/lib/theme-context"

function examDate(exam: ExamTimetableRow): Date | null {
  if (!exam.examDate) return null
  const parsed = new Date(`${exam.examDate}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function getLocation(exam: ExamTimetableRow) {
  const raw = String(exam.hall || "").replace(/\s+/g, " ").trim()
  const parsedRoom = raw.match(/LH\s*-?\s*\d+(?:[A-Z](?=$|[\s,/-]))?/i)?.[0]?.replace(/\s+/g, "").toUpperCase() || ""
  const room = exam.room || parsedRoom
  const floorMatch = raw.match(/(?:GROUND|FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|\d{1,2}(?:ST|ND|RD|TH))\s*(?:FLOOR)?/i)?.[0] || ""
  const floor = exam.floor || (floorMatch ? `${floorMatch.replace(/\s*floor\s*$/i, "").trim().toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())} Floor` : "")
  const roomPattern = room ? new RegExp(room.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null
  const parsedVenue = raw
    .replace(roomPattern || /$^/, " ")
    .replace(floorMatch ? new RegExp(floorMatch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : /$^/, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s,·-]+|[\s,·-]+$/g, "")
    .trim()
  const venue = parsedRoom || floorMatch ? parsedVenue : exam.venue || parsedVenue
  return { room, floor, venue }
}

function sessionLabel(value: string) {
  const match = value.match(/\b(FN|AN)\b(?:\s*\(([^)]+)\))?/i)
  if (!match) return value.replace(/^\d{1,2}-[A-Z]{3}-20\d{2}\s*/i, "").trim()
  const session = match[1].toUpperCase() === "FN" ? "Forenoon" : "Afternoon"
  const hours = match[2]?.replace(/\s*[-–]\s*/g, "–")
  return hours ? `${session} · ${hours}` : session
}

function ExamCard({ exam, state, isPoster }: { exam: ExamTimetableRow; state: "upcoming" | "past" | "pending" | "unscheduled"; isPoster: boolean }) {
  const location = getLocation(exam)
  const date = examDate(exam)
  const status = state === "past"
    ? "Exam completed"
    : state === "unscheduled"
      ? "No end-sem exam"
      : state === "pending"
        ? "Date pending"
        : location.room && exam.seat
          ? "Seat allotted"
          : "Seating pending"

  return (
    <article className={`overflow-hidden rounded-2xl transition-colors ${state === "past" ? "opacity-60" : ""} ${isPoster ? "border-2 border-[#111111] bg-white shadow-[3px_3px_0px_#111111]" : "border border-white/[0.07] bg-[var(--card-bg,rgba(24,24,27,0.72))] shadow-lg shadow-black/10"}`}>
      <div className={`h-1 ${state === "past" ? "bg-zinc-700" : state === "unscheduled" ? "bg-zinc-700" : "bg-rose-400/80"}`} />
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={`font-mono text-[11px] font-bold tracking-wide ${isPoster ? "text-rose-700" : state === "past" ? "text-zinc-500" : "text-rose-300"}`}>{exam.code}</p>
            <h2 className={`mt-1 text-[15px] font-semibold leading-snug ${isPoster ? "text-[#111111]" : "text-zinc-100"}`}>{exam.name || "Subject"}</h2>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${state === "past" || state === "unscheduled" ? isPoster ? "bg-zinc-100 text-zinc-600" : "bg-white/[0.05] text-zinc-400" : state === "pending" ? "bg-amber-400/10 text-amber-300" : isPoster ? "bg-rose-50 text-rose-700" : "bg-rose-400/10 text-rose-300"}`}>
            {status}
          </span>
        </div>

        {(exam.semester || exam.monthYear) && (
          <p className={`mt-2 text-[11px] ${isPoster ? "text-zinc-500" : "text-zinc-500"}`}>
            {[exam.semester && `Semester ${exam.semester}`, exam.monthYear].filter(Boolean).join(" · ")}
          </p>
        )}

        {date ? (
          <div className={`mt-4 flex items-center gap-3 rounded-xl p-3 ${state === "past" || state === "unscheduled" ? isPoster ? "bg-zinc-50" : "bg-white/[0.025]" : isPoster ? "bg-rose-50" : "bg-rose-400/[0.07]"}`}>
            <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${state === "past" ? isPoster ? "bg-zinc-200 text-zinc-500" : "bg-zinc-800 text-zinc-400" : isPoster ? "bg-white text-rose-700" : "bg-rose-400/10 text-rose-300"}`}>
              <span className="text-lg font-bold leading-none">{date.getDate()}</span>
              <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wide">{date.toLocaleDateString("en-IN", { month: "short" })}</span>
            </div>
            <div className="min-w-0">
              <p className={`text-sm font-semibold ${isPoster ? "text-[#111111]" : "text-zinc-100"}`}>
                {date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
              <p className={`mt-0.5 flex items-center gap-1.5 text-xs ${isPoster ? "text-zinc-600" : "text-zinc-400"}`}>
                <Clock3 className="h-3.5 w-3.5 shrink-0" />{sessionLabel(exam.dateSession)}
              </p>
            </div>
          </div>
        ) : state === "unscheduled" ? (
          <div className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs ${isPoster ? "bg-zinc-50 text-zinc-600" : "bg-white/[0.025] text-zinc-400"}`}>
            <CalendarDays className="h-4 w-4 shrink-0" /> No end-semester exam is scheduled for this subject.
          </div>
        ) : (
          <div className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs ${isPoster ? "bg-amber-50 text-amber-800" : "bg-amber-400/[0.06] text-amber-200"}`}>
            <CalendarClock className="h-4 w-4 shrink-0" /> The exam date has not been published yet.
          </div>
        )}

        {state !== "unscheduled" && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {location.room && <LocationItem icon={<DoorOpen className="h-3.5 w-3.5" />} label="Room" value={location.room} isPoster={isPoster} />}
            {location.floor && <LocationItem icon={<Layers3 className="h-3.5 w-3.5" />} label="Floor" value={location.floor} isPoster={isPoster} />}
            {location.venue && <LocationItem icon={<MapPin className="h-3.5 w-3.5" />} label="Venue" value={location.venue} isPoster={isPoster} />}
            {exam.seat && <LocationItem icon={<span className="text-[11px] font-bold">#</span>} label="Seat" value={exam.seat} isPoster={isPoster} />}
          </div>
        )}
        {state === "upcoming" && (!location.room || !exam.seat) && (
          <p className={`mt-3 text-[11px] ${isPoster ? "text-amber-800" : "text-amber-300"}`}>
            {location.room ? "Hall published; seat number is still pending." : "Exam date published; hall and seat allocation are pending."}
          </p>
        )}
      </div>
    </article>
  )
}

function LocationItem({ icon, label, value, isPoster }: { icon: React.ReactNode; label: string; value: string; isPoster: boolean }) {
  return (
    <div className={`min-w-0 rounded-xl px-2.5 py-2 ${isPoster ? "bg-zinc-50" : "bg-white/[0.035]"}`}>
      <p className={`flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider ${isPoster ? "text-zinc-500" : "text-zinc-500"}`}>{icon}{label}</p>
      <p className={`mt-1 truncate text-xs font-semibold ${isPoster ? "text-zinc-800" : "text-zinc-200"}`} title={value}>{value}</p>
    </div>
  )
}

export function ExamTimetableSection() {
  const isPoster = useIsPosterTheme()
  const { portalData, isPortalConnected, isSyncing, syncPortalData, openPortalLogin } = useStudentPortal()
  const exams = portalData?.examTimetable || []
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const groups = useMemo(() => {
    const upcoming: ExamTimetableRow[] = []
    const past: ExamTimetableRow[] = []
    const pending: ExamTimetableRow[] = []
    const unscheduled: ExamTimetableRow[] = []
    exams.forEach((exam) => {
      if (!exam.scheduled) unscheduled.push(exam)
      else {
        const date = examDate(exam)
        if (!date) pending.push(exam)
        else if (date < today) past.push(exam)
        else upcoming.push(exam)
      }
    })
    const byDate = (a: ExamTimetableRow, b: ExamTimetableRow) => (a.examDate || "").localeCompare(b.examDate || "") || a.code.localeCompare(b.code)
    return { upcoming: upcoming.sort(byDate), past: past.sort((a, b) => byDate(b, a)), pending: pending.sort(byDate), unscheduled }
  }, [exams, today.getFullYear(), today.getMonth(), today.getDate()])

  const sync = async () => {
    const ok = await syncPortalData({ forceRefresh: true })
    if (!ok && !isPortalConnected) openPortalLogin()
  }

  const headingClass = isPoster ? "text-[#111111]" : "text-zinc-100"
  const mutedClass = isPoster ? "text-zinc-500" : "text-zinc-500"
  return (
    <section className="min-h-full w-full px-3 pt-[3.75rem] pb-20 sm:px-4 lg:px-8 lg:pb-8">
      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`mb-1 text-[10px] font-bold uppercase tracking-[0.16em] ${isPoster ? "text-rose-700" : "text-rose-300"}`}>Academics · End-sem exams</p>
          <h1 className={`text-3xl font-bold tracking-tight font-display ${headingClass}`}>Exam Schedule</h1>
          <p className={`mt-1 text-sm ${mutedClass}`}>Exam dates, sessions, and your seating allocation in one place.</p>
        </div>
        <button onClick={() => void sync()} disabled={isSyncing} aria-label="Resync exam schedule" title="Resync exam schedule" className={`mt-0.5 inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl px-2.5 text-sm font-semibold transition disabled:opacity-50 sm:px-3 ${isPoster ? "bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] text-[#111111]" : "border border-white/10 bg-zinc-900/60 text-zinc-300 hover:bg-zinc-900"}`}>
          <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} /> <span className="hidden sm:inline">Resync</span>
        </button>
      </div>

      {!isPortalConnected ? (
        <div className={`rounded-2xl p-8 text-center ${isPoster ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111]" : "bg-zinc-900/60 ring-1 ring-white/5"}`}>
          <CalendarDays className={`mx-auto h-9 w-9 ${isPoster ? "text-[#111111]" : "text-rose-300"}`} />
          <h2 className={`mt-3 font-semibold ${headingClass}`}>Connect your Student Portal</h2>
          <p className={`mt-1 text-sm ${mutedClass}`}>Sign in to load your personalized end-sem exam schedule.</p>
          <button onClick={openPortalLogin} className={`mt-4 rounded-xl px-4 py-2 text-sm font-semibold ${isPoster ? "bg-[#111111] text-white" : "bg-rose-400 text-zinc-950"}`}>Connect portal</button>
        </div>
      ) : exams.length === 0 ? (
        <div className={`rounded-2xl p-8 text-center ${isPoster ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111]" : "bg-zinc-900/60 ring-1 ring-white/5"}`}>
          <CalendarDays className={`mx-auto h-9 w-9 ${isPoster ? "text-[#555555]" : "text-zinc-600"}`} />
          <h2 className={`mt-3 font-semibold ${headingClass}`}>No exam schedule found</h2>
          <p className={`mt-1 text-sm ${mutedClass}`}>Refresh to check for timetable updates from the Student Portal.</p>
        </div>
      ) : (
        <div className="space-y-7">
          {groups.upcoming.length > 0 && <ExamGroup title="Upcoming end-sem exams" count={groups.upcoming.length} isPoster={isPoster} exams={groups.upcoming} state="upcoming" />}
          {groups.pending.length > 0 && <ExamGroup title="Date to be announced" count={groups.pending.length} isPoster={isPoster} exams={groups.pending} state="pending" />}
          {groups.past.length > 0 && <ExamGroup title="Past exams" count={groups.past.length} isPoster={isPoster} exams={groups.past} state="past" />}
          {groups.unscheduled.length > 0 && <ExamGroup title="No end-sem exam" count={groups.unscheduled.length} isPoster={isPoster} exams={groups.unscheduled} state="unscheduled" />}
        </div>
      )}
    </section>
  )
}

function ExamGroup({ title, count, isPoster, exams, state }: { title: string; count: number; isPoster: boolean; exams: ExamTimetableRow[]; state: "upcoming" | "past" | "pending" | "unscheduled" }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className={`text-sm font-semibold ${isPoster ? "text-[#111111]" : "text-zinc-200"}`}>{title}</h2>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${isPoster ? "bg-zinc-100 text-zinc-600" : "bg-white/[0.05] text-zinc-400"}`}>{count}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {exams.map((exam, index) => <ExamCard key={`${exam.code}-${exam.examDate || "none"}-${index}`} exam={exam} state={state} isPoster={isPoster} />)}
      </div>
    </section>
  )
}

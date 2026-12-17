import { BookOpen, BookMarked, CalendarDays, CalendarRange, Calculator, ChartNoAxesCombined, Coffee, Files, GraduationCap, MapPinned, MessagesSquare, Megaphone, NotebookPen, Settings2, UserRound, UsersRound, Bot, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

const marks = {
  timetable: CalendarRange, courses: BookOpen, exams: GraduationCap,
  calendar: CalendarDays, planner: NotebookPen, gradex: ChartNoAxesCombined,
  notes: Files, mess: Coffee, calculator: Calculator, finder: UsersRound, map: MapPinned,
  profile: UserRound, settings: Settings2, feedback: MessagesSquare, updates: Megaphone, ai: Bot,
  resources: BookMarked,
} satisfies Record<string, LucideIcon>

export function PageTitle({page, label, children}: {
  page:keyof typeof marks
  label:string
  children:ReactNode
}) {
  const Icon = marks[page]
  return <div className="page-title">
    <div aria-hidden className="page-illustration"><Icon strokeWidth={1.8}/></div>
    <div>
      <p>{label}</p>
      <h1>{children}</h1>
    </div>
  </div>
}

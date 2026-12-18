"use client"

import { useEffect, useState, useCallback, useRef, createContext, useContext, Component } from "react"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { useAuth } from "@/lib/auth-context"
import { useTheme, applyThemeGlobally } from "@/lib/theme-context"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { MaintenanceOverlay } from "@/components/maintenance-overlay"
import { AppSidebar } from "@/components/app-sidebar"
import { LoginSyncScreen, UpdateOverlay, DataUnavailableScreen } from "@/components/app-shell-ui"
import { AndroidAnnouncementModal } from "@/components/android-announcement"
import type { TabType } from "@/lib/app-types"
import { VALID_TABS } from "@/lib/app-types"
import { writeCachedPhoto } from "@/lib/photo-cache"

export const AppContext = createContext<{ minimised: boolean; navigate: (tab: TabType, query?: URLSearchParams) => void }>({
  minimised: false,
  navigate: () => {},
})

export const useAppContext = () => useContext(AppContext)

import { WelcomeGuide } from "@/components/welcome-guide"
import { StudentGreeting } from "@/components/student-greeting"
import { DashboardSection } from "@/components/dashboard-section"
import { TimetableSection } from "@/components/timetable-section"
import { AttendanceSection } from "@/components/attendance-section"
import { CoursesSection } from "@/components/courses-section"
import { MarksSection } from "@/components/marks-section"
import { ExamTimetableSection } from "@/components/exam-timetable-section"
import { CalendarSection } from "@/components/calendar-section"
import { GradeXSection } from "@/components/gradex-section"
import { CalculatorSection } from "@/components/calculator-section"
import { AboutSection } from "@/components/profile"
import { PlannerSection } from "@/components/planner-section"
import { MessSection } from "@/components/mess-section"
import { NotesSection } from "@/components/notes-section"
import { UpdatesSection } from "@/components/updates-section"
import { CourseFeedback } from "@/components/course-feedback"
import { FeedbackSection } from "@/components/feedback-section"
import { SettingsSection } from "@/components/settings-section"
import { AiSection } from "@/components/ai-section"
import { FinderSection } from "@/components/finder-section"
import { CampusMapSection } from "@/components/campus-map-section"

const TAB_PAGE_MAP: Record<string, string> = {
  attendance: "My_Attendance",
  marks: "My_Attendance",
  timetable: "My_Time_Table_2023_24",
  courses: "My_Time_Table_2023_24",
  calendar: "Academic_Planner",
  planner: "Academic_Planner",
  about: "members/myprofile",
  notes: "notes",
  gradex: "gradex",
  updates: "updates",
  finder: "finder",
  map: "map",
}

const SECTION_MAP: Record<TabType, (props: { onNavigate: (tab: TabType) => void; minimised: boolean; isActive: boolean }) => React.ReactNode> = {
  dashboard:  (props) => <DashboardSection {...props} />,
  timetable:  (props) => <TimetableSection {...props} />,
  attendance: (props) => <AttendanceSection {...props} />,
  courses:    ()      => <CoursesSection />,
  marks:      ()      => <MarksSection />,
  exams:      ()      => <ExamTimetableSection />,
  calendar:   (props) => <CalendarSection onNavigate={(tab) => props.onNavigate(tab as TabType)} />,
  gradex:     ()      => <GradeXSection />,
  calculator: ()      => <CalculatorSection />,
  about:      ()      => <AboutSection />,
  planner:    ()      => <PlannerSection />,
  notes:      ()      => <NotesSection />,
  mess:       ()      => <MessSection />,
  updates:    (props) => <UpdatesSection {...props} />,
  "course-feedback": ({onNavigate}) => <CourseFeedback onReturn={()=>onNavigate("courses")} />,
  feedback:   ()      => <FeedbackSection />,
  settings:   (props) => <SettingsSection {...props} />,
  ai:         (props) => <AiSection {...props} />,
  finder:     ()      => <FinderSection />,
  map:        ()      => <CampusMapSection />,
}

function DisabledPageOverlay({ reason }: { reason: string }) {
  const { theme } = useTheme()
  const isPoster = theme?.mode === "poster" || (theme as any) === "poster" || (typeof document !== "undefined" && (document.documentElement.getAttribute("data-theme") === "poster" || document.documentElement.getAttribute("data-landing-mode") === "poster"))

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center p-4"
      style={{ backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)" }}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="paused-feature w-full max-w-sm rounded-[28px] border p-6 text-center"
        style={
          isPoster
            ? {
                background: "#ffffff",
                borderColor: "#111111",
                borderWidth: "2.5px",
                borderStyle: "solid",
                boxShadow: "6px 6px 0px #111111",
              }
            : {
                background: "var(--card-solid, #18181b)",
                borderColor: "rgba(248,113,113,0.25)",
                boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
              }
        }>
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center"
          style={
            isPoster
              ? { background: "#fee2e2", border: "2px solid #111111" }
              : { background: "rgba(248,113,113,0.15)", border: "1px solid rgba(248,113,113,0.2)" }
          }>
          <svg className="w-6 h-6" style={{ color: isPoster ? "#e11d48" : "#f87171" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 9l6 6" /><path d="M15 9l-6 6" />
          </svg>
        </div>
        <h3 className="text-lg font-black" style={{ color: isPoster ? "#111111" : "#fafafa" }}>Temporarily disabled</h3>
        <p className="text-sm mt-2 leading-relaxed" style={{ color: isPoster ? "#555555" : "#d4d4d8" }}>{reason}</p>
      </motion.div>
    </div>
  )
}

class TabErrorBoundary extends Component<{ children: React.ReactNode }, { error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="text-center max-w-sm">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background: "rgba(248,113,113,0.15)", border: "1px solid rgba(248,113,113,0.2)" }}>
              <svg className="w-6 h-6" style={{ color: "#f87171" }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <h2 className="text-lg font-black mb-2" style={{ color: "var(--text-primary)" }}>Something went wrong</h2>
            <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>{this.state.error.message}</p>
            <button onClick={() => { this.setState({ error: null }); window.location.reload() }}
              className="px-5 py-2.5 rounded-xl font-bold text-sm" style={{ background: "linear-gradient(135deg,#34d399,#10b981)", color: "#09090b" }}>
              Reload page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function BackgroundApplier() {
  const { theme } = useTheme()
  useEffect(() => { applyThemeGlobally(theme) }, [theme])
  return null
}

function MidnightRefreshBanner({ show, dismiss }: { show: boolean; dismiss: () => void }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="fixed top-16 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
          <div className="w-full max-w-md pointer-events-auto">
            <div className="relative flex gap-3 px-4 py-3.5 rounded-2xl border border-amber-500/30 bg-amber-950/60 shadow-xl shadow-black/40 overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
              <div className="shrink-0 w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/25 flex items-center justify-center mt-0.5">
                <svg className="w-4.5 h-4.5 text-amber-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className="animate-ping absolute inset-0 rounded-full bg-amber-400 opacity-75" />
                    <span className="relative rounded-full h-1.5 w-1.5 bg-amber-400" />
                  </span>
                  <p className="text-xs font-bold text-amber-300 tracking-wide">SRM Portal Maintenance — 12:00 AM</p>
                </div>
                <p className="text-[11px] text-amber-200/70 leading-relaxed">SRM Academia refreshes its database every night at midnight (12:00–12:05 AM). Your data may be temporarily unavailable or show stale values. Please wait a few minutes and refresh.</p>
              </div>
              <button onClick={dismiss} className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-amber-400/60 hover:text-amber-300 hover:bg-amber-500/15 transition-all mt-0.5" aria-label="Dismiss">
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function useMidnightRefreshWindow() {
  const [show, setShow] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const check = () => {
      const now = new Date()
      const inWindow = now.getHours() === 0 && now.getMinutes() < 5
      setShow(inWindow)
      if (!inWindow) setDismissed(false)
    }
    check()
    const id = setInterval(check, 15_000)
    return () => clearInterval(id)
  }, [])

  return { show: show && !dismissed, dismiss: useCallback(() => setDismissed(true), []) }
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isLoginSyncing, isBackgroundSyncing, dateToDoMap, user, disabledPages, logout, token } = useAuth()
  const router = useRouter()
  const [minimised, setMinimised] = useState(false)
  const { show: showMidnightBanner, dismiss: dismissMidnightBanner } = useMidnightRefreshWindow()

  const hasShownDashboard = useRef(false)
  const [photoReady, setPhotoReady] = useState(false)
  const [isFreshLogin, setFreshLogin] = useState(false)
  useEffect(() => {
    try {
      if (sessionStorage.getItem("fresh_login") === "1") {
        setFreshLogin(true)
        sessionStorage.removeItem("fresh_login")
      }
    } catch {}
  }, [])

  const [guideOpen, setGuideOpen] = useState(false)
  const [finishedGuide, setFinishedGuide] = useState(false)
  const [guideCategory, setGuideCategory] = useState<string | null>(null)
  const guideKey = "edutechsrm_welcome_v1_" + (user?.username || user?.name || "student")
  useEffect(() => {
    if (!isAuthenticated || !user) return
    try { setGuideOpen(!localStorage.getItem(guideKey)) }
    catch { setGuideOpen(true) }
  }, [isAuthenticated, guideKey, Boolean(user)])

  function finishGuide() {
    try { localStorage.setItem(guideKey, "1") } catch {}
    setFinishedGuide(true)
    setGuideCategory(null)
    setGuideOpen(false)
  }

  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const tabParam = params.get("tab") as TabType
      if (tabParam && VALID_TABS.includes(tabParam)) return tabParam
      const stored = sessionStorage.getItem("edutechsrm_initial_tab") as TabType
      if (stored && VALID_TABS.includes(stored)) {
        sessionStorage.removeItem("edutechsrm_initial_tab")
        return stored
      }
    }
    return "dashboard"
  })
  const [visitedTabs, setVisitedTabs] = useState<Set<TabType>>(new Set())

  useEffect(() => {
    if (!isAuthenticated && !isLoading) router.replace("/")
  }, [isAuthenticated, isLoading, router])


  // On page reload for returning users: wait for photo before showing dashboard
  useEffect(() => {
    if (!token) return
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setPhotoReady(true)
      return
    }
    setPhotoReady(false)
    const controller = new AbortController()
    const timeout = setTimeout(() => { controller.abort(); setPhotoReady(true) }, 5000)
    fetch("/api/srm/photo", { headers: { "x-access-token": token }, signal: controller.signal })
      .then(async (r) => {
        clearTimeout(timeout)
        if (r.ok) {
          const blob = await r.blob()
          const reader = new FileReader()
          reader.onloadend = () => { if (reader.result && typeof reader.result === "string") writeCachedPhoto(reader.result, token) }
          reader.readAsDataURL(blob)
        }
        setPhotoReady(true)
      })
      .catch(() => { clearTimeout(timeout); setPhotoReady(true) })
    return () => { controller.abort(); clearTimeout(timeout) }
  }, [token])

  // Full-screen loading during login or initial page load (not for manual refresh)
  const showFullSyncScreen = (!isAuthenticated && isLoading) || isLoginSyncing || (isAuthenticated && !hasShownDashboard.current && (isBackgroundSyncing || !photoReady))

  // Mark dashboard as shown once the sync screen is dismissed for the first time
  useEffect(() => {
    if (!showFullSyncScreen && isAuthenticated && !hasShownDashboard.current) {
      hasShownDashboard.current = true
    }
  }, [showFullSyncScreen, isAuthenticated])

  useEffect(() => {
    if (isAuthenticated) {
      setVisitedTabs(new Set(VALID_TABS))
    }
  }, [isAuthenticated])

  const navigate = useCallback((tab: TabType, query?: URLSearchParams) => {
    window.scrollTo({top:0,behavior:"instant"})
    setActiveTab(tab)
    const hash = tab==="about" && ["#custom-class","#od-ml-planner"].includes(location.hash) ? location.hash : ""
    window.history.pushState({ tab }, "", "/app"+(query ? "?" + query.toString() : "")+hash)
  }, [])

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (e.state?.tab && VALID_TABS.includes(e.state.tab)) {
        setActiveTab(e.state.tab)
      } else {
        setActiveTab("dashboard")
      }
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  const renderSection = useCallback((tab: TabType, isActive: boolean) => {
    const SectionRenderer = SECTION_MAP[tab]
    if (!SectionRenderer) return null
    const pageId = TAB_PAGE_MAP[tab]
    const paused = tab === "attendance" || tab === "marks"
    const disabledEntry = paused ? { reason: "We’re updating the Student Portal connection for SRM’s new sign-in process." } : pageId ? (disabledPages || []).find((d: { page: string }) => d.page === pageId) : null
    if (disabledEntry) {
      return (
        <div className="relative">
          <div inert aria-hidden="true" className="blur-sm pointer-events-none select-none max-h-[70vh] min-h-[50vh] overflow-hidden">
            <SectionRenderer onNavigate={navigate} minimised={minimised} isActive={isActive} />
          </div>
          <DisabledPageOverlay reason={disabledEntry.reason} />
        </div>
      )
    }
    return <SectionRenderer onNavigate={navigate} minimised={minimised} isActive={isActive} />
  }, [navigate, disabledPages, minimised])

  // Data unavailable when authenticated but no user data
  const showDataUnavailable = isAuthenticated && !isLoginSyncing && !isBackgroundSyncing && photoReady && !user

  if (showFullSyncScreen) {
    return (
      <>
        <MaintenanceOverlay />
        <LoginSyncScreen variant={isFreshLogin ? "login" : "reload"} />
      </>
    )
  }

  if (showDataUnavailable) {
    return (
      <>
        <MaintenanceOverlay />
        <DataUnavailableScreen onSignOut={() => { logout(); window.location.href = "/login" }} />
      </>
    )
  }

  if (!isAuthenticated) return null

  return (
    <AppContext.Provider value={{ minimised, navigate }}>
      <BackgroundApplier />
      {!guideOpen && !finishedGuide && <StudentGreeting name={user?.name || "Student"} dayOrders={dateToDoMap || {}} />}
      <MidnightRefreshBanner show={showMidnightBanner} dismiss={dismissMidnightBanner} />
      <MaintenanceOverlay />
      <UpdateOverlay />
      {guideOpen ? <WelcomeGuide name={user?.name || "Student"} onCategory={setGuideCategory} onFinish={finishGuide} /> : <AndroidAnnouncementModal />}
      <div className="min-h-screen relative overflow-hidden flex flex-col selection:bg-emerald-500/30">
        <Navbar guideCategory={guideOpen ? guideCategory : undefined} activeTab={activeTab} setActiveTab={(tab) => navigate(tab as TabType)} minimised={minimised} setMinimised={setMinimised} />
        <main className="w-full pb-14 pt-2 sm:pb-10 lg:pb-8 lg:px-6 lg:pt-5 flex-1 flex flex-col">
          <div className="w-full lg:grid lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[318px_minmax(0,1fr)] lg:gap-6 lg:items-start">
            <AppSidebar activeTab={activeTab} setActiveTab={(tab) => navigate(tab as TabType)} />
            <div className="min-w-0 flex-1 flex flex-col">
              <AnimatePresence mode="wait">
                {Array.from(VALID_TABS).map(tab => {
                  if (!visitedTabs.has(tab)) return null
                  if (tab !== activeTab) return null
                  return (
                    <motion.div data-section={tab} key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }} className="flex-1 flex flex-col">
                      <TabErrorBoundary>
                        {renderSection(tab, true)}
                      </TabErrorBoundary>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </AppContext.Provider>
  )
}

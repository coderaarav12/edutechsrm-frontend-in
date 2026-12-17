"use client"

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    ;(window as any).__deferredPrompt = e
  })
}

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Header } from "@/components/Header"
import { PublicFooter } from "@/components/public-footer"
import { AndroidPreview } from "@/components/android-preview"
import { AcademiaLogin } from "@/components/academia-login"
import { CampusBackdrop } from "@/components/campus-backdrop"
import { siteFaq } from "@/lib/site-faq"
import { useAuth } from "@/lib/auth-context"
import { MaintenanceOverlay } from "@/components/maintenance-overlay"
import { LoginSyncScreen, UpdateOverlay } from "@/components/app-shell-ui"



import { LogIn, Plus } from "lucide-react"

function RollingCount({ value }: { value: string }) {
  return (
    <dd>
      <span className="sr-only">{value}</span>
      <span className="rolling-count" aria-hidden="true">
        {Array.from(value, (char, index) => {
          if (!/\d/.test(char)) return char
          const digits = Array.from({length: 11 + Number(char)}, (_, i) => i % 10)
          return (
            <span className="count-digit" key={index}>
              <span style={{ animationDelay: index * 70 + "ms" }}>{digits.join("\n")}</span>
            </span>
          )
        })}
      </span>
    </dd>
  )
}

interface SessionExpiredModalProps {
  onLogin: () => void
  onClose: () => void
}

function SessionExpiredModal({ onLogin, onClose }: SessionExpiredModalProps) {
  useEffect(()=>{
    function escape(e: KeyboardEvent) { if(e.key==="Escape") onClose() }
    window.addEventListener("keydown", escape)
    return ()=>window.removeEventListener("keydown",escape)
  },[onClose])
  return (
    <motion.div role="dialog" aria-modal="true" aria-label="Session expired"
      initial={{opacity:0,y:12}} animate={{opacity:1,y:0}}
      onClick={e=>e.stopPropagation()} className="session-copy edition-panel w-full max-w-sm rounded-3xl">
      <p className="edition-label">SRM Academia</p>
      <h2>Session <em>expired.</em></h2>
      <p>Sign in again to return to your dashboard.</p>
      <div className="session-actions">
        <button onClick={onClose}>Close</button>
        <button onClick={onLogin}><LogIn size={16}/>Sign in again</button>
      </div>
    </motion.div>
  )
}

export default function Home() {
  const { isAuthenticated, isLoading, isLoginSyncing, sessionExpired, dismissSessionExpired } = useAuth()
  const router = useRouter()
  const hasRedirected = useRef(false)
  const wasLoginSyncing = useRef(false)
  if (isLoginSyncing) wasLoginSyncing.current = true



  // Redirect authenticated users to /app
  useEffect(() => {
    if (isAuthenticated && !hasRedirected.current) {
      hasRedirected.current = true
      if (wasLoginSyncing.current) {
        try { sessionStorage.setItem("fresh_login", "1") } catch {}
      }
      router.replace("/app")
    }
  }, [isAuthenticated, router])

  // Reset redirect flag when auth state changes back to unauthenticated
  useEffect(() => {
    if (!isAuthenticated) {
      hasRedirected.current = false
      wasLoginSyncing.current = false
    }
  }, [isAuthenticated])

  if (isAuthenticated || isLoginSyncing) return <LoginSyncScreen variant={wasLoginSyncing.current ? "login" : "reload"} />

  function focusLogin() {
    document.getElementById("sign-in")?.scrollIntoView({block: "center"})
    document.querySelector<HTMLInputElement>("#sign-in input:not([disabled])")?.focus({preventScroll: true})
  }

  return (
    <>
      <MaintenanceOverlay />
      <UpdateOverlay />
      <Header onLoginClick={focusLogin} />
      <main className="campus-home">
        <div className="home-stage">
          <CampusBackdrop />
          <div className="home-grid">
            <div className="home-intro">
              <span>SRMIST · Kattankulathur</span>
              <h1>Your campus, <em>in one place.</em></h1>
              <p>See your day order, check your timetable and submit course feedback from one dashboard.</p>
              <dl className="home-stats" aria-label="EdutechSRM usage">
                <div><dt>Active users</dt><RollingCount value="250+" /></div>
                <div><dt>Users tried</dt><RollingCount value="1,000+" /></div>
              </dl>
            </div>
            <div className="login-page-bg" id="sign-in" aria-busy={isLoading}>
              <AcademiaLogin embedded />
            </div>
            <AndroidPreview />
          </div>
        </div>
        <section className="home-faq" id="faq">
          <h2>Frequently asked <em>questions.</em></h2>
          <div>
            {siteFaq.map(({q, a}) => (
              <details key={q}>
                <summary>{q}<Plus size={19} /></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
      <AnimatePresence>
        {sessionExpired && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => dismissSessionExpired()}
          >
            <SessionExpiredModal
              onClose={() => dismissSessionExpired()}
              onLogin={() => {
                dismissSessionExpired()
                requestAnimationFrame(focusLogin)
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

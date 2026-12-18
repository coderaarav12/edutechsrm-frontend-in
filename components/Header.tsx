"use client"

import { createPortal } from "react-dom"
import styles from "./mobile-navigation.module.css"
import { ThemeButton, ThemePanel } from "@/components/theme-panel"
import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth } from "@/lib/auth-context"
import {
  ArrowRight,
  Home,
  LayoutDashboard,
  Mail,
  MapPin,
  Palette,
  Menu,
  ArrowUpRight,
  BookOpen,
  Share2,
  Smartphone,
  Users,
  X,
} from "lucide-react"
import { QrCode } from "./qr-code"


export type LandingMode = "night" | "poster"

interface HeaderProps {
  onLoginClick?: () => void
  solid?: boolean
  mode?: LandingMode | "paper" | "blueprint"
  onModeChange?: (mode: LandingMode, coords?: { x: number; y: number }) => void
}

export function Header({ onLoginClick, solid, mode, onModeChange }: HeaderProps = {}) {
  const [internalMode, setInternalMode] = useState<LandingMode>(() => {
    return mode === "poster" || mode === "paper" ? "poster" : "night"
  })

  useEffect(() => {
    if (mode === "poster" || mode === "night") {
      setInternalMode(mode as LandingMode)
    }
  }, [mode])

  useEffect(() => {
    const syncFromDOM = () => {
      if (typeof document === "undefined") return
      const domLanding = document.documentElement.getAttribute("data-landing-mode")
      if (domLanding === "poster" || domLanding === "night") {
        setInternalMode(domLanding)
        return
      }
      const domTheme = document.documentElement.getAttribute("data-theme")
      if (domTheme === "poster") {
        setInternalMode("poster")
        return
      }
      if (domTheme === "dark") {
        setInternalMode("night")
        return
      }
      const saved = localStorage.getItem("edutechsrm-landing-mode") || localStorage.getItem("edutechsrm_landing_mode")
      if (saved === "poster" || saved === "night") {
        setInternalMode(saved as LandingMode)
      } else {
        setInternalMode("night")
      }
    }

    syncFromDOM()

    const handleSync = (e: Event) => {
      const customEvent = e as CustomEvent<any>
      const detail = customEvent?.detail
      let nextMode: LandingMode | null = null

      if (typeof detail === "string") {
        if (detail === "poster" || detail === "night") nextMode = detail
      } else if (detail && typeof detail === "object") {
        if (detail.mode === "poster" || detail.mode === "night") {
          nextMode = detail.mode
        }
      }

      if (nextMode) {
        setInternalMode(nextMode)
      } else {
        syncFromDOM()
      }
    }

    window.addEventListener("landing-mode-change", handleSync)
    window.addEventListener("storage", handleSync)
    window.addEventListener("edutechsrm_theme_event", handleSync)
    return () => {
      window.removeEventListener("landing-mode-change", handleSync)
      window.removeEventListener("storage", handleSync)
      window.removeEventListener("edutechsrm_theme_event", handleSync)
    }
  }, [])

  const currentMode: LandingMode =
    (mode === "poster" || mode === "night")
      ? (mode as LandingMode)
      : internalMode

  const isPoster = currentMode === "poster"

  const { isAuthenticated } = useAuth()
  const pathname = usePathname()
  const menu = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [mobileTheme, setMobileTheme] = useState(false)

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)")
    const closeOnResize = () => { if (desktop.matches) menu.current?.close() }
    desktop.addEventListener("change", closeOnResize)
    return () => desktop.removeEventListener("change", closeOnResize)
  }, [])
  const [scrolled, setScrolled] = useState(false)
  const elevated = scrolled || solid
  const [showSharePopup, setShowSharePopup] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const handleLoginClick = () => {
    menu.current?.close()
    if (isAuthenticated) {
      window.location.href = "/"
      return
    }
    if (onLoginClick) onLoginClick()
    else window.location.href = "/login"
  }

  const navLinks = [
    { href: "/home", label: "Home", icon: Home },
    { href: "/explore", label: "Campus map", icon: MapPin },
    { href: "/faculty", label: "Faculty", icon: Users },
    { href: "/download", label: "Download", icon: Smartphone },
    { href: "/about", label: "About", icon: BookOpen },
    { href: "/contact", label: "Developer", icon: Mail },
  ]

  return (
    <>
      <style>{`
        [data-theme="poster"] .header-brand-wordmark,
        [data-landing-mode="poster"] .header-brand-wordmark {
          color: #111111 !important;
        }
        [data-theme="poster"] .header-nav-island,
        [data-landing-mode="poster"] .header-nav-island {
          background-color: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 3px 3px 0px #111111 !important;
        }
        [data-theme="poster"] .header-mode-toggle,
        [data-landing-mode="poster"] .header-mode-toggle {
          background-color: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 2px 2px 0px #111111 !important;
        }
        [data-theme="poster"] .header-login-cta,
        [data-landing-mode="poster"] .header-login-cta {
          background: #111111 !important;
          color: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 2px 2px 0px #111111 !important;
        }
      `}</style>
      <header
        className={`site-mast ${styles.mast} fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
          isPoster
            ? elevated
              ? "bg-[#f7f5f0]/95 backdrop-blur-xl border-b-2 border-[#111111] shadow-[0_4px_20px_rgba(0,0,0,0.06)] py-2.5 sm:py-3 px-3 sm:px-8 lg:px-12"
              : "bg-[#f7f5f0]/80 backdrop-blur-md border-b border-[#111111]/10 py-3 sm:py-4 px-3 sm:px-8 lg:px-12"
            : elevated
              ? "bg-[#06080d]/90 backdrop-blur-2xl border-b border-white/[0.08] shadow-[0_12px_32px_rgba(0,0,0,0.4)] py-2.5 sm:py-3 px-3 sm:px-8 lg:px-12"
              : "bg-transparent py-3 sm:py-4 px-3 sm:px-8 lg:px-12"
        }`}
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="w-full relative flex items-center justify-between gap-2 sm:gap-4">
          {/* ── Brand Wordmark (Left) ── */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 z-10">
            <Link
              href="/"
              className="flex items-center gap-2 group no-underline"
              aria-label="edutechsrm home"
            >
              <span
                className={`header-brand-wordmark text-[17px] sm:text-[19px] font-black tracking-tight font-display transition-colors ${
                  isPoster ? "text-[#111111]" : "text-white"
                }`}
              >
                edutechsrm
              </span>
            </Link>
          </div>

          <nav className="site-links hidden lg:flex" aria-label="Explore">
            {navLinks.map(({href, label, icon: Icon}) => (
              <Link key={href} href={href} aria-current={pathname === href || (href === "/home" && pathname === "/") ? "page" : undefined}>
                <Icon size={16} />{label}
              </Link>
            ))}
          </nav>

          {/* ── Right Actions & Utilities (Right) ── */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 z-10">
            {/* Social Icons (Discreet & Polished) */}
            <div className="hidden xl:flex items-center gap-1 mr-1">
              <a
                href="https://instagram.com/edutechsrm"
                target="_blank"
                rel="noopener noreferrer"
                title="Instagram @edutechsrm"
                aria-label="Instagram"
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                  isPoster
                    ? "text-[#111111]/70 hover:text-[#111111] hover:bg-black/5"
                    : "text-zinc-400 hover:text-pink-400 hover:bg-pink-400/10"
                }`}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>

              <a
                href="https://linkedin.com/company/edutechsrm"
                target="_blank"
                rel="noopener noreferrer"
                title="LinkedIn @edutechsrm"
                aria-label="LinkedIn"
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                  isPoster
                    ? "text-[#111111]/70 hover:text-[#111111] hover:bg-black/5"
                    : "text-zinc-400 hover:text-sky-400 hover:bg-sky-400/10"
                }`}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                  <rect x="2" y="9" width="4" height="12" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>

              <button
                type="button"
                onClick={() => setShowSharePopup(true)}
                title="Share EdutechSRM"
                aria-label="Share"
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                  isPoster
                    ? "text-[#111111]/70 hover:text-[#111111] hover:bg-black/5"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Share2 size={14} />
              </button>
            </div>

            <div className="hidden lg:flex"><ThemeButton /></div>
            <button className={styles.login} onClick={handleLoginClick}>
              {isAuthenticated ? "Dashboard" : "Sign in"}
            </button>
            {/* Primary Login / Dashboard CTA */}
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={handleLoginClick}
              style={{ color: isPoster ? "#ffffff" : undefined }}
              className={`header-login-cta hidden lg:inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-black tracking-wide uppercase transition-all cursor-pointer keep-white shrink-0 ${
                isPoster
                  ? "bg-[#111111] text-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:shadow-[3px_3px_0px_#111111] hover:bg-zinc-800 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                  : "bg-gradient-to-r from-emerald-400 to-teal-400 text-zinc-950 shadow-[0_0_15px_rgba(52,211,153,0.3)] hover:brightness-110 active:scale-95"
              }`}
            >
              {isAuthenticated ? (
                <>
                  <LayoutDashboard size={12} className="sm:w-3.5 sm:h-3.5" />
                  <span className="hidden sm:inline">Dashboard</span>
                  <span className="sm:hidden">App</span>
                </>
              ) : (
                <>
                  <span>Login</span>
                  <ArrowRight size={12} className="sm:w-3.5 sm:h-3.5" />
                </>
              )}
            </motion.button>

            <button type="button" className={styles.toggle} ref={toggle}
              onClick={() => menu.current?.showModal()} aria-label="Open menu" aria-haspopup="dialog">
              <Menu size={23} strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </header>

      <dialog ref={menu} className={styles.menu} aria-label="Site menu"
        onClick={event => { if (event.target === event.currentTarget) menu.current?.close() }}>
        <div>
          <div className={styles.bar}>
            <h2>Menu</h2>
            <button type="button" aria-label="Close menu" onClick={() => menu.current?.close()}><X size={22}/></button>
          </div>
          <nav aria-label="Explore pages">
            {navLinks.map(({href, label, icon: Icon}) => {
              const active = pathname === href || (href === "/home" && pathname === "/")
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}
                  onClick={() => menu.current?.close()}>
                  <Icon size={19} strokeWidth={1.8}/>
                  {label}
                </Link>
              )
            })}
          </nav>
          <div className={styles.tools}>
            <button type="button" onClick={() => { menu.current?.close(); setMobileTheme(true) }}>
              <Palette size={18}/>Theme
            </button>
            <a href="https://instagram.com/edutechsrm" target="_blank" rel="noopener noreferrer">
              Instagram <ArrowUpRight size={14}/>
            </a>
            <a href="https://linkedin.com/company/edutechsrm" target="_blank" rel="noopener noreferrer">
              LinkedIn <ArrowUpRight size={14}/>
            </a>
          </div>
          <button className={styles.enter} onClick={handleLoginClick}>
            {isAuthenticated ? "Open dashboard" : "Sign in to Academia"} <ArrowRight size={18}/>
          </button>
        </div>
      </dialog>
      {mobileTheme && createPortal(<ThemePanel open onClose={() => {
        setMobileTheme(false)
        toggle.current?.focus()
      }}/>, document.body)}

      {/* ── Share Modal ── */}
      <AnimatePresence>
        {showSharePopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSharePopup(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog" aria-modal="true" aria-label="Share EdutechSRM" className={`edition-panel share-panel w-full max-w-sm rounded-3xl p-6 text-center relative ${
                isPoster
                  ? "bg-[#f7f5f0] border-3 border-[#111111] shadow-[6px_6px_0px_#111111]"
                  : "bg-zinc-900 border border-white/10 shadow-2xl"
              }`}
            >
              <button
                onClick={() => setShowSharePopup(false)}
                className={`absolute top-4 right-4 w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                  isPoster
                    ? "bg-white border-2 border-[#111111] text-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-zinc-100"
                    : "bg-white/10 text-zinc-300 hover:text-white"
                }`}
                aria-label="Close share popup"
              >
                <X size={14} />
              </button>

              <h3
                className={`text-base font-black font-display mb-1 ${
                  isPoster ? "text-[#111111]" : "text-white"
                }`}
              >
                Share edutechsrm
              </h3>
              <p
                className={`text-xs mb-5 font-mono ${
                  isPoster ? "text-[#111111]/60" : "text-zinc-400"
                }`}
              >
                Scan the code or send a link
              </p>

              <div
                className={`flex justify-center p-3 rounded-2xl mb-5 ${
                  isPoster ? "bg-white border-2 border-[#111111] shadow-[3px_3px_0px_#111111]" : "bg-black/40 border border-white/5"
                }`}
              >
                <QrCode size={220} />
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  data-action="primary" onClick={async () => {
                    const url = "https://edutechsrm.in"
                    const title = "edutechsrm"
                    const text = "Your SRM timetable, courses and campus tools in one place."
                    if (typeof navigator.share === "function") {
                      try {
                        await navigator.share({ title, text, url })
                      } catch {}
                    } else {
                      try {
                        await navigator.clipboard.writeText(url)
                      } catch {}
                    }
                  }}
                  data-theme-keep="white"
                  style={{
                    color: isPoster ? "#ffffff" : undefined,
                    backgroundColor: isPoster ? "#111111" : undefined,
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer keep-white ${
                    isPoster
                      ? "border-2 border-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-zinc-800 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                      : "bg-emerald-500 text-zinc-950 font-black shadow-md hover:bg-emerald-400"
                  }`}
                >
                  <span className="keep-white" style={{ color: isPoster ? "#ffffff" : undefined }}>
                    Share via apps
                  </span>
                </button>
                <button
                  onClick={async (e) => {
                    try {
                      const btn = e.currentTarget
                      await navigator.clipboard.writeText("https://edutechsrm.in")
                      const orig = "Copy link"
                      btn.textContent = "Copied!"
                      setTimeout(() => {
                        btn.textContent = orig
                      }, 1500)
                    } catch {}
                  }}
                  style={{
                    color: isPoster ? "#111111" : undefined,
                    backgroundColor: isPoster ? "#ffffff" : undefined,
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isPoster
                      ? "border-2 border-[#111111] shadow-[2px_2px_0px_#111111] hover:bg-zinc-50 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                      : "bg-white/5 border border-white/10 text-zinc-300 hover:text-white"
                  }`}
                >
                  Copy link
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}


"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowLeft, Lock, Rocket } from "lucide-react"
import { AcademiaLogin } from "@/components/academia-login"
import { ThemeButton } from "@/components/theme-panel"

export default function LoginPage() {
  return (
    <>


      <div className="login-page-bg relative min-h-screen bg-[#070a0e] text-zinc-100 flex flex-col justify-between selection:bg-emerald-400 selection:text-black">
        {/* Top Header */}
        <div className="w-full pt-6 px-4 sm:px-8 max-w-7xl mx-auto flex items-center justify-between z-20">
          <Link href="/" className="login-return-btn inline-flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] transition-all backdrop-blur-md text-zinc-300 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Return Home
          </Link>

          <div className="flex items-center gap-3">
            <span className="login-sync-badge hidden sm:inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-emerald-400 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Live Academia Sync
            </span>

            <ThemeButton />
          </div>
        </div>

        {/* Main Content Area */}
        <div className="relative flex-1 flex items-center justify-center px-4 py-12 sm:px-6 z-10">
          <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Column: Creative Editorial Hero & Live Telemetry (Desktop/Laptop only) */}
            <motion.div 
              initial={{ opacity: 0, x: -25 }} 
              animate={{ opacity: 1, x: 0 }} 
              transition={{ duration: 0.5 }}
              className="hidden lg:block lg:col-span-6 space-y-6 text-left"
            >
              <div className="login-badge-telemetry inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-mono font-bold tracking-wider uppercase text-zinc-300 backdrop-blur-md">
                <Lock className="h-3.5 w-3.5 text-emerald-400" /> SYS_AUTH // 001 PROTOCOL
              </div>

              <h1 className="login-hero-heading text-3xl sm:text-5xl font-black font-display tracking-tight text-white leading-[1.08]">
                Sign in to your <br />
                <span className="font-serif italic font-normal text-emerald-400">academic ledger.</span>
              </h1>

              <p className="login-hero-sub text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
                Sign in with SRM Academia to access your timetable, day orders, courses and course feedback.
              </p>

              {/* Editorial Feature Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="login-feature-item rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 backdrop-blur-md flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold font-mono tracking-wide text-zinc-200">Secure SRM Sign-In</span>
                    <span className="block text-[11px] text-zinc-400">Academic data synced to your dashboard</span>
                  </div>
                </div>

                <div className="login-feature-item rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 backdrop-blur-md flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-center shrink-0">
                    <Rocket className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold font-mono tracking-wide text-zinc-200">Instant Offline Cache</span>
                    <span className="block text-[11px] text-zinc-400">Works without campus WiFi</span>
                  </div>
                </div>
              </div>

              {/* Creative Handwritten Sticky Note */}
              <div className="login-note-sticker relative inline-block rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 transform -rotate-1 max-w-md">
                <p className="text-xs sm:text-sm font-handwriting text-amber-300 font-medium" style={{ fontFamily: "var(--font-caveat, 'Caveat', cursive)", fontSize: "17px", lineHeight: "1.3" }}>
                  “You can submit course feedback with just your Academia login.”
                </p>
                <span className="block text-[10px] font-mono uppercase tracking-widest text-amber-400/70 mt-1">— EdutechSRM Core System</span>
              </div>
            </motion.div>

            {/* Right Column: High-Craft Login Form */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-6 w-full max-w-md mx-auto"
            >
              <AcademiaLogin />
            </motion.div>
          </div>
        </div>

        {/* Minimal Footer with status */}
        <div className="login-bottom-bar w-full py-5 px-4 text-center z-10 border-t border-white/5">
          <p className="login-bottom-bar text-[11px] font-mono text-zinc-400">
            edutechsrm // Secure Reverse-Proxy Handshake // SRMIST KTR
          </p>
        </div>
      </div>
    </>
  )
}

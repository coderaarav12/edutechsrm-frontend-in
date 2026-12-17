"use client"

import { PortalNotice } from "@/components/portal-notice"
import type React from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Eye, EyeOff, Loader2, Lock, Mail, AlertCircle } from "lucide-react"
import { loginToSRM } from "@/lib/srm-api"
import { useAuth } from "@/lib/auth-context"
import { TurnstileWidget } from "@/components/turnstile-widget"
import { normalizeSrmEmail as normalizeSavedSrmEmail, readAcademiaCredentials, saveAcademiaCredentials } from "@/lib/local-credentials"

function normalizeSrmEmail(value: string): string {
  return normalizeSavedSrmEmail(value)
}

function netIdFromEmail(value: string): string {
  return normalizeSrmEmail(value).split("@")[0].trim().toLowerCase()
}

function isDemoCredentials(emailVal: string, passVal: string): boolean {
  const netId = netIdFromEmail(emailVal)
  return (netId === "dm1234" || netId === "demo") && passVal.trim() === "edutechsrm@124"
}

export function AcademiaLogin({ embedded = false }: { embedded?: boolean } = {}) {
  const router = useRouter()
  const { login, isAuthenticated } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [captchaAnswer, setCaptchaAnswer] = useState("")
  const [captchaImage, setCaptchaImage] = useState<string | null>(null)
  const [cdigest, setCdigest] = useState<string | null>(null)
  const [showCaptchaStep, setShowCaptchaStep] = useState(false)
  const [showTurnstile, setShowTurnstile] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState("")
  const [turnstileKey, setTurnstileKey] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")


  useEffect(() => {
    const savedCredentials = readAcademiaCredentials()
    if (savedCredentials) {
      setEmail((current) => current || savedCredentials.email)
      setPassword((current) => current || savedCredentials.password)
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated && !embedded) router.replace("/")
  }, [isAuthenticated, embedded, router])

  const finishLogin = async (token: string, normalizedEmail: string) => {
    const isDemoAuth = isDemoCredentials(email, password)
    if (!isDemoAuth) saveAcademiaCredentials(normalizedEmail, password)
    try {
      localStorage.setItem("__srmites_count", String((Number(localStorage.getItem("__srmites_count")) || 120) + 1))
      localStorage.setItem("edutechsrm_netid", netIdFromEmail(normalizedEmail))
      localStorage.setItem("edutechsrm_srm_email", normalizedEmail)
      localStorage.setItem("edutechsrm_skip_portal", "true")
    } catch {}
    await login(token)
    if (!embedded) router.replace("/")
  }

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!email || !password) {
      setError("Please enter your SRM NetID and Academia password.")
      return
    }

    const normalizedEmail = normalizeSrmEmail(email)
    if (!normalizedEmail.endsWith("@srmist.edu.in")) {
      setError("Please use your SRM email address (@srmist.edu.in) or NetID.")
      return
    }
    setIsLoading(true)
    try {
      const token = showTurnstile ? turnstileToken : undefined
      const result = await loginToSRM(normalizedEmail, password, undefined, undefined, token)
      if (result.requiresCaptcha) {
        setCaptchaImage(result.captchaImage || null)
        setCdigest(result.cdigest || null)
        setShowCaptchaStep(true)
        setIsLoading(false)
        return
      }
      if (result.success && result.token) {
        await finishLogin(result.token, normalizedEmail)
      } else if ("requiresTurnstile" in result && (result as any).requiresTurnstile) {
        setShowTurnstile(true)
        setTurnstileKey((k) => k + 1)
        setTurnstileToken("")
        setError("Complete the bot check below to continue.")
      } else {
        setTurnstileToken("")
        setTurnstileKey((k) => k + 1)
        const rawErr = String(result.error || "").trim()
        const lower = rawErr.toLowerCase()
        if (lower.includes("busy") || lower.includes("rate limit") || lower.includes("429")) {
          setError("SRM Academia server is busy. Please wait 20-30 seconds and try again.")
        } else if (lower.includes("unavailable") || lower.includes("maintenance") || lower.includes("502") || lower.includes("503")) {
          setError("SRM Academia server is temporarily unavailable. Please try again in a moment.")
        } else if (!rawErr || lower.includes("credential") || lower.includes("auth") || lower.includes("password") || lower.includes("invalid") || lower.includes("user") || lower.includes("failed")) {
          setError("Invalid SRM Academia credentials. Your NetID or Academia password is incorrect.")
        } else {
          setError(rawErr)
        }
      }
    } catch {
      setError("Unable to connect to SRM Academia. Please check your internet connection.")
    } finally {
      setIsLoading(false)
    }
  }

  const submitCaptcha = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!captchaAnswer) return setError("Please enter the Academia security CAPTCHA.")
    setError("")
    setIsLoading(true)
    try {
      const normalizedEmail = normalizeSrmEmail(email)
      const result = await loginToSRM(normalizedEmail, password, captchaAnswer, cdigest || "")
      if (result.success && result.token) {
        await finishLogin(result.token, normalizedEmail)
      } else {
        setError(result.error || "Academia security CAPTCHA verification failed. Please try again.")
        setCaptchaAnswer("")
      }
    } catch {
      setError("Unable to connect to SRM Academia. Please check your internet connection.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <style>{`
        .login-input { width: 100%; height: 50px; border-radius: 14px; border: 1.5px solid rgba(255,255,255,0.12); background: rgba(8,11,16,0.92); color: #f4f4f5; padding-left: 42px; padding-right: 12px; outline: none; box-shadow: inset 0 1px 0 rgba(255,255,255,0.04); transition: all 0.2s; font-size: 14px; }
        .login-input:focus { border-color: #34d399; box-shadow: 0 0 0 3px rgba(52,211,153,0.15); }
        .login-input::placeholder { color: #9595a1; }
        .login-btn { width: 100%; border-radius: 14px; border: 1px solid rgba(255,255,255,0.16); cursor: pointer; height: 50px; font-weight: 900; font-size: 16px; color: #07120d; background: linear-gradient(135deg, #34d399, #10b981); box-shadow: 0 12px 28px rgba(16,185,129,0.30); transition: all 0.2s; letter-spacing: 0.01em; }
        .login-btn:hover { box-shadow: 0 16px 36px rgba(16,185,129,0.40); transform: translateY(-1px); }
        .login-btn:active { transform: translateY(0); box-shadow: 0 6px 16px rgba(16,185,129,0.25); }
        .login-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

        /* Poster Mode Styles */
        html[data-landing-mode="poster"] .login-page-bg {
          background-color: #f7f5f0 !important;
          background-image:
            linear-gradient(to right, rgba(17, 17, 17, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(17, 17, 17, 0.035) 1px, transparent 1px) !important;
          background-size: 54px 54px !important;
          color: #111111 !important;
        }
        html[data-landing-mode="poster"] .login-card-container {
          background: #ffffff !important;
          border: 2.5px solid #111111 !important;
          box-shadow: 8px 8px 0px #111111 !important;
          color: #111111 !important;
        }
        html[data-landing-mode="poster"] .login-card-title {
          color: #111111 !important;
        }
        html[data-landing-mode="poster"] .login-card-subtitle {
          color: #52525b !important;
          font-weight: 500 !important;
        }
        html[data-landing-mode="poster"] .login-header-icon {
          background: #ecfdf5 !important;
          border: 2px solid #111111 !important;
          color: #059669 !important;
          box-shadow: 3px 3px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-hero-heading {
          color: #111111 !important;
        }
        html[data-landing-mode="poster"] .login-hero-sub {
          color: #27272a !important;
        }
        html[data-landing-mode="poster"] .login-field-label {
          color: #18181b !important;
          font-weight: 800 !important;
          letter-spacing: 0.05em !important;
        }
        html[data-landing-mode="poster"] .login-forgot-link {
          color: #52525b !important;
          font-weight: 600 !important;
          text-decoration: underline !important;
          text-decoration-color: rgba(17,17,17,0.2) !important;
        }
        html[data-landing-mode="poster"] .login-forgot-link:hover {
          color: #059669 !important;
          text-decoration-color: #059669 !important;
        }
        html[data-landing-mode="poster"] .login-input {
          background: #ffffff !important;
          border: 2px solid #111111 !important;
          color: #111111 !important;
          box-shadow: 2px 2px 0px #111111 !important;
          font-weight: 600 !important;
        }
        html[data-landing-mode="poster"] .login-input:focus {
          border-color: #059669 !important;
          box-shadow: 3.5px 3.5px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-input::placeholder {
          color: #71717a !important;
          font-weight: 500 !important;
        }
        html[data-landing-mode="poster"] .login-input-icon {
          color: #71717a !important;
        }
        html[data-landing-mode="poster"] .login-password-toggle {
          background: #ffffff !important;
          border: 1.5px solid #111111 !important;
          color: #18181b !important;
          box-shadow: 1.5px 1.5px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-password-toggle:hover {
          background: #f4f4f5 !important;
          color: #111111 !important;
        }
        html[data-landing-mode="poster"] .login-captcha-box {
          background: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 2px 2px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-captcha-input {
          letter-spacing: 0.12em !important;
          font-weight: 800 !important;
        }
        html[data-landing-mode="poster"] .login-portal-error {
          background: #fffbeb !important;
          border: 2px solid #b45309 !important;
          color: #92400e !important;
          box-shadow: 3px 3px 0px #b45309 !important;
          font-weight: 600 !important;
        }
        html[data-landing-mode="poster"] .login-main-error {
          background: #fef2f2 !important;
          border: 2px solid #dc2626 !important;
          color: #991b1b !important;
          box-shadow: 3px 3px 0px #dc2626 !important;
          font-weight: 600 !important;
        }
        html[data-landing-mode="poster"] .login-btn {
          background: #111111 !important;
          color: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 4px 4px 0px #111111 !important;
          font-weight: 900 !important;
          letter-spacing: 0.02em !important;
        }
        html[data-landing-mode="poster"] .login-btn:hover {
          background: #18181b !important;
          color: #ffffff !important;
          box-shadow: 6px 6px 0px #111111 !important;
          transform: translate(-1px, -1px) !important;
        }
        html[data-landing-mode="poster"] .login-btn:active {
          transform: translate(2px, 2px) !important;
          box-shadow: 2px 2px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-legal-box {
          border-top: 1.5px solid rgba(17,17,17,0.12) !important;
        }
        html[data-landing-mode="poster"] .login-legal-text {
          color: #52525b !important;
          font-weight: 500 !important;
        }
        html[data-landing-mode="poster"] .login-legal-link {
          color: #059669 !important;
          font-weight: 700 !important;
          text-decoration: underline !important;
          text-decoration-color: rgba(5,150,105,0.4) !important;
        }
        html[data-landing-mode="poster"] .login-legal-link:hover {
          color: #047857 !important;
        }
        html[data-landing-mode="poster"] .login-step2-captcha-box {
          background: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 4px 4px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-badge-telemetry {
          background: #ffffff !important;
          border: 2px solid #111111 !important;
          color: #111111 !important;
          box-shadow: 3px 3px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-note-sticker {
          background: #fef08a !important;
          border: 2px solid #111111 !important;
          color: #111111 !important;
          box-shadow: 4px 4px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-note-sticker p {
          color: #78350f !important;
        }
        html[data-landing-mode="poster"] .login-note-sticker span {
          color: #92400e !important;
        }
        html[data-landing-mode="poster"] .login-feature-item {
          background: #ffffff !important;
          border: 2px solid #111111 !important;
          box-shadow: 4px 4px 0px #111111 !important;
          color: #111111 !important;
        }
        html[data-landing-mode="poster"] .login-feature-item span {
          color: #111111 !important;
        }
        html[data-landing-mode="poster"] .login-return-btn {
          background: #ffffff !important;
          border: 2px solid #111111 !important;
          color: #111111 !important;
          box-shadow: 3px 3px 0px #111111 !important;
        }
        html[data-landing-mode="poster"] .login-bottom-bar {
          color: #52525b !important;
          border-color: rgba(17,17,17,0.12) !important;
          font-weight: 600 !important;
        }
        html[data-landing-mode="poster"] .login-sync-badge {
          background: #ffffff !important;
          border: 1.5px solid #111111 !important;
          color: #059669 !important;
          box-shadow: 2px 2px 0px #111111 !important;
        }
      `}</style>
    <div className="login-card-container relative overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.04] p-6 sm:p-8 backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.50)]">

      <div className="mb-6">
        {!embedded && <p className="edition-label">EdutechSRM / Academia</p>}
        <h2 className="login-card-title">{showCaptchaStep?<>Security <em>check</em></>:embedded ? <>Academia <em>login</em></> : <>Welcome <em>back.</em></>}</h2>
        <p className="login-card-subtitle mt-2 text-sm text-zinc-400">{showCaptchaStep?"Enter the code to finish signing in.":"Sign in with your SRM student account."}</p>
      </div>

      {!showCaptchaStep ? (
        <form onSubmit={submitLogin} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="srm-email" className="login-field-label text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">SRM NetID / Email</label>
            <div className="relative">
              <Mail className="login-input-icon pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input id="srm-email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="NetID or SRM email" autoComplete="username" required className="login-input" />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="srm-password" className="login-field-label text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">Password</label>
              <a href="https://academia.srmist.edu.in/reset" target="_blank" rel="noopener noreferrer" className="login-forgot-link text-[11px] text-zinc-400 hover:text-emerald-400 transition-colors">
                Forgot password?
              </a>
            </div>
            <div className="relative">
              <Lock className="login-input-icon pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input id="srm-password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" autoComplete="current-password" required className="login-input" style={{ paddingRight: 44 }} />
              <button type="button" aria-label={showPassword?"Hide password":"Show password"} onClick={() => setShowPassword((v) => !v)} className="login-password-toggle absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-zinc-400 hover:text-white transition-colors" style={{ width: 32, height: 32 }}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="login-main-error flex items-start gap-2.5 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-400 leading-relaxed">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <div>
                <span className="font-mono font-bold uppercase tracking-wider text-[11px] text-red-400 block mb-0.5">Academia Authentication Error</span>
                <span>{error}</span>
              </div>
            </div>
          )}

          <PortalNotice/>

          {showTurnstile && (
            <TurnstileWidget key={turnstileKey} onSuccess={(token) => setTurnstileToken(token)} />
          )}

          <button type="submit" disabled={isLoading || (showTurnstile && !turnstileToken)} className="login-btn mt-1">
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Verifying Credentials...
              </span>
            ) : (
              "Sign in to Academia"
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={submitCaptcha} className="flex flex-col gap-4">
          {captchaImage && (
            <div className="login-step2-captcha-box overflow-hidden rounded-2xl bg-white p-3 border border-white/20 text-center">
              <img src={captchaImage.startsWith("data:") ? captchaImage : `data:image/png;base64,${captchaImage}`} alt="CAPTCHA" className="h-20 w-full object-contain" />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label className="login-field-label text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">Enter Security CAPTCHA</label>
            <input
              value={captchaAnswer}
              onChange={(e) => setCaptchaAnswer(e.target.value)}
              placeholder="Enter letters shown above"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              required
              className="login-input"
              style={{ paddingLeft: 14 }}
            />
          </div>
          {error && (
            <div className="login-main-error flex gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400 leading-relaxed">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}
            </div>
          )}
          <button type="submit" disabled={isLoading} className="login-btn">
            {isLoading ? <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Confirming...</span> : "Verify & Sign In"}
          </button>
        </form>
      )}

      <div className="login-legal-box mt-6 pt-5 border-t border-white/10 text-center">
        <p className="login-legal-text text-[11px] text-zinc-400 leading-relaxed">
          By authenticating, you accept the{" "}
          <Link href="/terms" className="login-legal-link text-emerald-400 underline decoration-emerald-400/40 hover:text-emerald-300">Terms of Service</Link>
          {" "}and{" "}
          <Link href="/privacy" className="login-legal-link text-emerald-400 underline decoration-emerald-400/40 hover:text-emerald-300">Privacy Policy</Link>.
        </p>
      </div>
    </div>
    </>
  )
}

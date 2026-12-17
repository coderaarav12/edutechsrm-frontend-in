import Link from "next/link"
import { ArrowRight, ShieldCheck } from "lucide-react"
import { ThemeButton } from "@/components/theme-panel"

export default function LoggedOutPage() {
  return <main className="session-end">
    <div className="absolute top-5 right-5"><ThemeButton/></div>
    <section className="session-copy">
      <ShieldCheck size={56} strokeWidth={1.4} className="mb-8"/>
      <p className="edition-label">EdutechSRM / Account</p>
      <h1>Signed <em>out.</em></h1>
      <p>Your session on this device has ended.</p>
      <div className="session-actions">
        <Link href="/">Home</Link>
        <Link href="/login">Sign in again <ArrowRight size={18}/></Link>
      </div>
    </section>
  </main>
}

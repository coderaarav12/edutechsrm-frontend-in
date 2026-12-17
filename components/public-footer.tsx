"use client"

import Link from "next/link"
import { ArrowUp, ArrowUpRight } from "lucide-react"

const groups = [
  { title: "Campus", links: [["Campus map", "/explore"], ["Faculty finder", "/faculty"], ["Academia sign-in", "/login"]] },
  { title: "EdutechSRM", links: [["About", "/about"], ["Download", "/download"], ["Documentation", "/docs"], ["Motion reel", "/reel"]] },
  { title: "Community", links: [["Contact Aarav", "/contact"], ["Instagram", "https://instagram.com/edutechsrm"], ["LinkedIn", "https://linkedin.com/company/edutechsrm"], ["GitHub", "https://github.com/coderaarav12/edutechsrm-frontend-in"]] },
]

export function PublicFooter() {
  return (
    <footer className="campus-footer">
      <div>
        <section>
          <div>
            <Link className="footer-brand" href="/">edutechsrm</Link>
            <p>Built by Aarav Goel for students at SRMIST Kattankulathur.</p>
            <a className="store-link" href="https://play.google.com/store/apps/details?id=in.edutechsrm.app" target="_blank" rel="noopener noreferrer">Get it on Google Play <ArrowUpRight size={16} /></a>
          </div>
          {groups.map(group => (
            <nav key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              {group.links.map(([label, href]) => href.startsWith("/") ? (
                <Link key={href} href={href}>{label}</Link>
              ) : (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight size={13} /></a>
              ))}
            </nav>
          ))}
        </section>
        <div className="footer-legal">
          <span>© {new Date().getFullYear()} EdutechSRM · Independent of SRM Institute</span>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <button onClick={() => window.scrollTo({top: 0, behavior: "instant"})} aria-label="Back to top"><ArrowUp size={18} /></button>
        </div>
      </div>
    </footer>
  )
}

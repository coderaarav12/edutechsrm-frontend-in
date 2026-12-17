"use client"

import { useState } from "react"
import { ArrowUpRight, Bookmark, Copy, Github, Heart, Instagram, Mail } from "lucide-react"
import { Header } from "@/components/Header"
import { useSupport } from "@/lib/use-support"
import { SupportModal } from "@/components/support-modal"
import { PublicFooter } from "@/components/public-footer"

const contacts = [
  { icon: Mail, label: "Email", handle: "admin@edutechsrm.in", href: "mailto:admin@edutechsrm.in" },
  { icon: Instagram, label: "Instagram", handle: "@edutechsrm", href: "https://www.instagram.com/edutechsrm" },
  { icon: Github, label: "GitHub", handle: "@coderaarav12", href: "https://github.com/coderaarav12" },
  { icon: Bookmark, label: "LinkedIn", handle: "Aarav Goel", href: "https://www.linkedin.com/in/aaravgoel12/" },
]

export default function ContactPage() {
  const { isSupportOpen, handleSupportClick, closeSupport } = useSupport()
  const [notice, setNotice] = useState("")
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(contacts[0].handle)
      setNotice("Email address copied")
    } catch {
      setNotice("Select admin@edutechsrm.in to copy the address.")
    }
  }

  return (
    <>
      <Header />
      <main className="project-page">
        <div className="developer-intro">
          <img src="/aarav_goel.jpg" alt="Aarav Goel" width={360} height={400} />
          <section>
            <p className="edition-label">Developer · SRMIST KTR</p>
            <h1>Aarav <em>Goel</em></h1>
            <p>I study computer science at SRM and built EdutechSRM between lectures and commutes. I wanted a quicker way to check my next class, find a room and pull up course notes.</p>
            <div className="project-actions">
              <a href="mailto:admin@edutechsrm.in" data-action="primary"><Mail size={17}/> Email me</a>
              <button onClick={handleSupportClick}><Heart size={17}/> Support the project</button>
            </div>
          </section>
        </div>
        <section className="device-guide">
          <div>
            <h2>Get in <em>touch.</em></h2>
            <p>Found a bug? Include the page, your device and what you expected to happen. Leave out passwords and student records.</p>
            <a href="/about">Read the project story <ArrowUpRight size={17}/></a>
          </div>
          <div className="contact-list">
            {contacts.map(({icon: Icon, label, handle, href}) => (
              <div key={href}>
                <a href={href} target={label === "Email" ? undefined : "_blank"} rel="noopener noreferrer">
                  <Icon size={19}/><span><strong>{label}</strong>{handle}</span><ArrowUpRight size={17}/>
                </a>
                {label === "Email" && <button onClick={copyEmail} aria-label="Copy email address"><Copy size={17}/></button>}
              </div>
            ))}
            <span role="status">{notice}</span>
          </div>
        </section>
      </main>
      <SupportModal isOpen={isSupportOpen} onClose={closeSupport} />
      <PublicFooter />
    </>
  )
}

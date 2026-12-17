"use client"

import { useState } from "react"
import { ArrowUpRight, Copy, Download, Laptop, Smartphone } from "lucide-react"
import { Header } from "@/components/Header"
import { PublicFooter } from "@/components/public-footer"
import { AndroidPreview } from "@/components/android-preview"
import { QrCode } from "@/components/qr-code"

const playStore = "https://play.google.com/store/apps/details?id=in.edutechsrm.app"

export default function DownloadPage() {
  const [notice, setNotice] = useState("")
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(playStore)
      setNotice("Google Play link copied")
    } catch {
      setNotice("Copy unavailable. Open Google Play to share the link.")
    }
  }

  return (
    <>
      <Header />
      <main className="project-page">
        <div className="download-hero">
          <section>
            <p className="edition-label">EdutechSRM for Android</p>
            <h1>EdutechSRM <em>Studio.</em></h1>
            <p>Choose from <strong>650+ live wallpapers</strong> and switch between day and night themes. Get Studio, your timetable, attendance and marks in the EdutechSRM Android app.</p>
            <div className="project-actions">
              <a href={playStore} target="_blank" rel="noopener noreferrer" data-action="primary"><Download size={18}/> Google Play</a>
              <button onClick={copyLink}><Copy size={16}/> Copy link</button>
            </div>
            <span role="status">{notice}</span>
            <div className="download-code">
              <QrCode size={184} data={playStore} />
              <p>Scan with your Android phone to open Google Play.</p>
            </div>
          </section>
          <AndroidPreview startAtStudio />
        </div>
        <section className="device-guide">
          <div>
            <h2>Prefer the <em>web?</em></h2>
            <p>Use Academia in your browser. Student Portal features are temporarily unavailable on the web.</p>
            <a href="/#sign-in">Open Academia login <ArrowUpRight size={17}/></a>
          </div>
          <div>
            <article><Smartphone/><div><h3>iPhone and iPad</h3><p>Open edutechsrm.in in Safari. Tap Share, then Add to Home Screen.</p></div></article>
            <article><Laptop/><div><h3>Desktop</h3><p>Open the site in Chrome or Edge. Choose Install in the address bar if it’s available.</p></div></article>
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  )
}

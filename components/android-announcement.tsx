"use client"

import { useEffect, useRef } from "react"
import { ArrowUpRight, X } from "lucide-react"
import { PlayStoreIcon } from "./portal-notice"
import styles from "./android-announcement.module.css"

const STORAGE_KEY = "edutechsrm_android_announcement_seen"

export function AndroidAnnouncementModal() {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!/android/i.test(navigator.userAgent)) return
    try {
      if (localStorage.getItem(STORAGE_KEY) === "1") return
    } catch {}

    // The signed-in greeting lasts 2.4 seconds.
    const timer = window.setTimeout(() => dialog.current?.showModal(), 2500)
    return () => window.clearTimeout(timer)
  }, [])

  function dismiss() {
    dialog.current?.close()
    try { localStorage.setItem(STORAGE_KEY, "1") } catch {}
  }

  return (
    <dialog ref={dialog} aria-labelledby="android-heading" className={styles.card}
      onCancel={dismiss} onClick={event => { if (event.target === event.currentTarget) dismiss() }}>
      <div>
        <header>
          <img src="/edutechsrm-192.png" alt="" width={46} height={46} />
          <strong>edutechsrm</strong>
          <button type="button" onClick={dismiss} aria-label="Close Android app preview"><X size={19}/></button>
        </header>
        <h2 id="android-heading">Your campus <em>on Android.</em></h2>
        <p>Check attendance, marks and your timetable with full Student Portal access in the Android app.</p>
        <section>
          <div>
            <span>edutechsrm Studio</span>
            <strong>650+</strong>
            <p>live wallpapers</p>
          </div>
          <img src="/android-preview/studio.png" alt="" loading="lazy" />
        </section>
        <a href="https://play.google.com/store/apps/details?id=in.edutechsrm.app"
          target="_blank" rel="noopener noreferrer" onClick={dismiss}>
          <PlayStoreIcon/> Get it on Google Play <ArrowUpRight size={17}/>
        </a>
        <button type="button" className={styles.stay} onClick={dismiss}>Continue on the web</button>
      </div>
    </dialog>
  )
}

"use client"

import { useRef, useState, type TouchEvent } from "react"
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from "lucide-react"

const screens = [
  ["home", "Dashboard"], ["timetable", "Timetable"], ["attendance", "Attendance"],
  ["marks", "Marks"], ["explore", "Explore"], ["profile", "Profile"], ["notes", "Notes"],
  ["studio", "Studio"], ["live-gallery", "Live Gallery"], ["settings", "Settings"],
  ["notifications", "Notifications"], ["calculator", "Calculator"], ["od-ml", "OD/ML simulator"],
  ["welcome", "Welcome"], ["widgets", "Widget previews"], ["feedback-review", "Feedback review"],
  ["feedback-completed", "Feedback complete"],
]

export function AndroidPreview({ startAtStudio = false }: { startAtStudio?: boolean }) {
  const [index, setIndex] = useState(startAtStudio ? screens.findIndex(([slug]) => slug === "studio") : 0)
  const dialog = useRef<HTMLDialogElement>(null)
  const [file, label] = screens[index]
  const start = useRef<{x:number; y:number} | null>(null)
  const position = (offset: number) => (index + offset + screens.length) % screens.length
  const move = (offset: number) => setIndex(current => (current + offset + screens.length) % screens.length)
  const gestures = {
    onTouchStart(event: TouchEvent) {
      const finger = event.touches[0]
      start.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null
    },
    onTouchCancel() { start.current = null },
    onTouchMove(event: TouchEvent) {
      if (event.touches.length !== 1) start.current = null
    },
    onTouchEnd(event: TouchEvent) {
      const initial = start.current
      start.current = null
      if (!initial) return
      const finger = event.changedTouches[0]
      const dx = finger.clientX - initial.x
      const dy = finger.clientY - initial.y
      if (Math.abs(dx) >= 24 && Math.abs(dx) > Math.abs(dy) * 1.25) move(dx < 0 ? 1 : -1)
    },
  }

  return (
    <section className="android-preview" aria-label="EdutechSRM for Android" aria-roledescription="carousel">
      <div className="android-phones" {...gestures}>
        {[-1, 0, 1].map(offset => {
          const [slug, screen] = screens[index === 0 && offset === -1 ? 2 : position(offset)]
          return <img key={screen} data-offset={offset}
            src={"/android-preview/" + slug + ".png"}
            width={405} height={900} draggable={false}
            alt={offset === 0 ? `EdutechSRM Android app showing ${screen}` : ""}
          />
        })}
        <button className="open-preview" aria-label="Enlarge Android screenshot" onClick={() => dialog.current?.showModal()}><Maximize2 size={17} /></button>
      </div>
      <div className="android-controls">
        <button onClick={() => move(-1)} aria-label="Previous screenshot"><ArrowLeft size={17} /></button>
        <span aria-live="polite">{label} <small>{index+1} / {screens.length}</small></span>
        <button onClick={() => move(1)} aria-label="Next screenshot"><ArrowRight size={17} /></button>
      </div>
      {!startAtStudio && <p className="studio-caption">EdutechSRM Studio · <strong>650+ live wallpapers</strong></p>}
      <a href="https://play.google.com/store/apps/details?id=in.edutechsrm.app" target="_blank" rel="noopener noreferrer">
        Get the Android app on Google Play <ArrowUpRight size={16} />
      </a>
      <dialog {...gestures} ref={dialog} className="screenshot-viewer" aria-label="Android screenshots"
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") move(-1)
          if (event.key === "ArrowRight") move(1)
        }}>
        <img src={"/android-preview/" + file + ".png"} alt={label} />
        <button aria-label="Close screenshot" onClick={() => dialog.current?.close()}><X size={19}/></button>
        <div className="android-controls">
          <button aria-label="Previous image" onClick={() => move(-1)}><ArrowLeft size={18}/></button>
          <span aria-live="polite">{label}</span>
          <button aria-label="Next image" onClick={() => move(1)}><ArrowRight size={18}/></button>
        </div>
      </dialog>
    </section>
  )
}

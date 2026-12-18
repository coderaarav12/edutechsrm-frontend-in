"use client"

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type TouchEvent } from "react"
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, Pause, Play, X } from "lucide-react"

import { animate, motion, useMotionValue, useTransform, type MotionValue } from "framer-motion"

const screens = [
  ["home", "Dashboard"], ["timetable", "Timetable"], ["attendance", "Attendance"],
  ["marks", "Marks"], ["explore", "Explore"], ["profile", "Profile"], ["notes", "Notes"],
  ["studio", "Studio"], ["live-gallery", "Live Gallery"], ["settings", "Settings"],
  ["notifications", "Notifications"], ["calculator", "Calculator"], ["od-ml", "OD/ML simulator"],
  ["welcome", "Welcome"], ["widgets", "Widget previews"], ["feedback-review", "Feedback review"],
  ["feedback-completed", "Feedback complete"],
]

const motionQuery = "(prefers-reduced-motion: reduce)"
function watchMotionPreference(update: () => void) {
  const query = window.matchMedia(motionQuery)
  query.addEventListener("change", update)
  return () => query.removeEventListener("change", update)
}

const wrap = (n: number) => ((n % screens.length) + screens.length) % screens.length

function Phone({ number, focus, active }: { number: number; focus: MotionValue<number>; active: boolean }) {
  const [slug, name] = screens[wrap(number)]
  const distance = useTransform(focus, value => number - value)
  const x = useTransform(distance, [-2, -1, -.5, 0, .5, 1, 2], ["-98%", "-75%", "-51%", "0%", "51%", "75%", "98%"])
  const rotate = useTransform(distance, [-2, 0, 2], [-16, 0, 16])
  const rotateY = useTransform(distance, [-2, 0, 2], [24, 0, -24])
  const scale = useTransform(distance, [-2, -1, 0, 1, 2], [.7, .87, 1, .87, .7])
  const opacity = useTransform(distance, [-1.95, -1, 0, 1, 1.95], [0, .84, 1, .84, 0])
  const zIndex = useTransform(distance, d => Math.round(100 - Math.abs(d) * 40))
  return <motion.img style={{ x, rotate, rotateY, scale, opacity, zIndex }}
    src={"/android-preview/" + slug + ".png"} width={405} height={900} draggable={false}
    alt={active ? "EdutechSRM Android app showing " + name : ""} />
}

export function AndroidPreview({ startAtStudio = false }: { startAtStudio?: boolean }) {
  const [cursor, setCursor] = useState(startAtStudio ? screens.findIndex(([slug]) => slug === "studio") : 0)
  const index = wrap(cursor)
  const focus = useMotionValue(cursor)
  const reduced = useSyncExternalStore(
    watchMotionPreference,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  )
  const stage = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(true)
  const [visible, setVisible] = useState(false)
  const [hovered, setHovered] = useState(false)
  const autoplay = playing && !reduced
  const drag = useRef<{ id: number; x: number; y: number; origin: number; width: number } | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [file, label] = screens[index]
  const start = useRef<{x:number; y:number} | null>(null)
  function settle(target: number) {
    focus.stop()
    if (reduced) focus.set(target)
    else animate(focus, target, { type: "spring", stiffness: 135, damping: 23, mass: 1, restDelta: .001 })
    setCursor(target)
  }

  function move(offset: number) {
    setPlaying(false)
    settle(cursor + offset)
  }

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= .5), { threshold: .5 })
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!autoplay || !visible || hovered) return
    const timer = window.setInterval(() => {
      if (document.hidden || drag.current) return
      animate(focus, cursor + 1, { duration: 1.05, ease: [.4, 0, .15, 1] })
      setCursor(cursor + 1)
    }, 4800)
    return () => window.clearInterval(timer)
  }, [autoplay, cursor, focus, hovered, visible])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || (event.target as HTMLElement).closest("button")) return
    const width = event.currentTarget.querySelector("img")!.offsetWidth
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: focus.get(), width }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== event.pointerId || reduced) return
    const dx = event.clientX - d.x
    if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(event.clientY - d.y)) return
    focus.stop()
    focus.set(d.origin - Math.max(-1, Math.min(1, dx / d.width)))
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    const dx = event.clientX - d.x
    const dy = event.clientY - d.y
    if (Math.abs(dx) >= 24 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      move(dx < 0 ? 1 : -1)
    } else if (Math.hypot(dx, dy) < 6) {
      const area = event.currentTarget.getBoundingClientRect()
      const side = event.clientX - area.left - area.width / 2
      if (Math.abs(side) > d.width / 2) move(Math.sign(side))
      else { setPlaying(false); settle(cursor); dialog.current?.showModal() }
    } else settle(cursor)
  }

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
      <div className="android-phones" ref={stage}
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onPointerCancel={() => { if (drag.current) { drag.current = null; settle(cursor) } }}>
        {[-2,-1,0,1,2].map(offset => (
          <Phone key={cursor + offset} number={cursor + offset} focus={focus} active={offset === 0} />
        ))}
        <button className="open-preview" aria-label="Enlarge Android screenshot"
          onClick={() => { setPlaying(false); dialog.current?.showModal() }}><Maximize2 size={17}/></button>
      </div>
      <div className="android-controls">
        <button onClick={() => move(-1)} aria-label="Previous screenshot"><ArrowLeft size={17} /></button>
        <span aria-live={autoplay ? "off" : "polite"}>{label} <small>{index+1} / {screens.length}</small></span>
        <button onClick={() => move(1)} aria-label="Next screenshot"><ArrowRight size={17} /></button>
        {!reduced && <button onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause slideshow" : "Play slideshow"}>
          {playing ? <Pause size={15}/> : <Play size={15}/>}
        </button>}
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

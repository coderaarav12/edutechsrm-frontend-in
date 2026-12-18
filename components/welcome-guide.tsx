"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ThemeModeChoices } from "./theme-panel"
import { AppearanceControls } from "./appearance-controls"
import styles from "./welcome-guide.module.css"

const groups = [
  ["Home", "See today’s classes, your next break, and quick links on the dashboard."],
  ["Academics", "Check your timetable, courses, exams, and calendar. Attendance and Marks are currently paused."],
  ["Tools", "Submit course feedback, find a professor, check the mess menu, or explore the campus map."],
  ["Account", "Open your profile, change your appearance in Settings, read updates, or send feedback."],
]

export function WelcomeGuide({ name, onCategory, onFinish }: {
  name: string
  onCategory: (category: string | null) => void
  onFinish: () => void
}) {
  const [step, setStep] = useState(0)
  const [desktop, setDesktop] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const spot = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const group = groups[step - 4]
  useLayoutEffect(() => {
    const media = matchMedia("(min-width:1024px)")
    const update = () => setDesktop(media.matches)
    update()
    media.addEventListener("change", update)
    const node = dialog.current!
    node.showModal()
    return () => { media.removeEventListener("change", update); node.close() }
  }, [])
  useEffect(() => {
    heading.current?.focus({preventScroll:true})
    const category = group?.[0].toLowerCase()
    onCategory(!desktop && category && category !== "home" ? category : null)
    if (!category) return
    const selector = desktop ? '[data-nav-group="' + (category === "home" ? "Dashboard" : group[0]) + '"]'
      : category === "home" ? '[data-guide-tab="home"]' : '[aria-label="' + category + ' navigation"]'
    let frame = 0
    let scrolled = false
    function position() {
      const target = document.querySelector(selector)
      if (target && spot.current) {
        if (desktop && !scrolled) {
          target.scrollIntoView({block:"nearest",behavior:"instant"})
          scrolled = true
        }
        const rect = target.getBoundingClientRect()
        Object.assign(spot.current.style, {left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px"})
      }
      frame = requestAnimationFrame(position)
    }
    position()
    return () => cancelAnimationFrame(frame)
  }, [desktop, group, onCategory])
  const first = name.trim().split(/\s+/)[0]
  const titles = ["Welcome, " + first, "Choose your theme", "Style your cards", "Set the finishing touches"]
  const descriptions = ["Make EdutechSRM yours, then take a quick tour of your " + (desktop ? "sidebar." : "bottom navigation."), "Pick a palette to see it across your dashboard.", "Try a soft surface, a clean outline, or a raised card.", "Choose button fills, corners, and the spacing that feels comfortable."]
  return <dialog ref={dialog} className={styles.stage} data-touring={Boolean(group)} aria-labelledby="guide-title" onCancel={event=>{event.preventDefault();onFinish()}}>
    <div ref={spot} className={styles.spot} aria-hidden="true" key={step}/>
    <section className={styles.card}>
      <header><span>{desktop ? "Desktop" : "Mobile"} guide · {step + 1} / 9</span><button onClick={onFinish}>Skip guide</button></header>
      <h2 ref={heading} tabIndex={-1} id="guide-title">{group ? group[0] === "Home" && desktop ? "Dashboard" : group[0] : titles[step] || "You’re ready, " + first}</h2>
      <p>{group ? (desktop ? "In the sidebar. " : group[0] === "Home" ? "On the bottom bar. " : "This menu opens from the bottom bar. ") + group[1] : descriptions[step] || "Your choices are saved. You can revisit them anytime in Settings."}</p>
      {step === 1 && <ThemeModeChoices includeCustom={false}/>}
      {(step === 2 || step === 3) && <AppearanceControls visible={step === 2 ? "cards" : "details"}/>}
      <div className={styles.actions}>{step > 0 && <button onClick={()=>setStep(step-1)}>Back</button>}
        <button data-action="primary" onClick={()=>step === 8 ? onFinish() : setStep(step+1)}>{step === 8 ? "Finish" : step === 0 ? "Get started" : "Next"}</button></div>
    </section>
  </dialog>
}

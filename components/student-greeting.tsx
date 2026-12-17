"use client"

import { useEffect, useState } from "react"
import { CampusSketch } from "./campus-sketch"

function period(hour: number) {
  if (hour < 5 || hour >= 21) return "Good night"
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}

export function StudentGreeting({ name, dayOrders }: {
  name: string
  dayOrders: Record<string, number | string>
}) {
  const [now] = useState(() => new Date())
  const [visible, setVisible] = useState(true)
  const label = period(now.getHours())
  const date = now.toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" })
  const key = [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-")
  const order = dayOrders[key]

  useEffect(() => {
    if (!visible) return
    const hide = () => setVisible(false)
    const timer = window.setTimeout(hide, 2400)
    const skip = (event: KeyboardEvent) => {
      if (["Escape", "Enter", " ", "Tab"].includes(event.key)) hide()
    }
    window.addEventListener("keydown", skip)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("keydown", skip)
    }
  }, [visible])

  if (!visible) return null
  return (
    <button type="button" className="student-greeting" onClick={() => setVisible(false)}
      onAnimationEnd={e => {
        if (e.target === e.currentTarget) setVisible(false)
      }}>
      <span className="greeting-stage">
        <CampusSketch />
        <span className="greeting-line">{label},</span>
        <em>{name.trim() || "Student"}</em>
        <span className="greeting-date">{date}{order ? " · Day order " + order : ""}</span>
      </span>
      <span className="sr-only">Skip greeting</span>
    </button>
  )
}

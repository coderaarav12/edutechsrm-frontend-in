"use client"

import { useRef, useState } from "react"
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion"
import { ArrowUpRight, CalendarDays, Library, Palette } from "lucide-react"
import { Header } from "./Header"
import { PublicFooter } from "./public-footer"

const scenes = [
  { icon: Palette, screen: "live-gallery", title: "EdutechSRM Studio", text: "Choose from 650+ live wallpapers for the Android app. Pair a daytime look with a night theme in Studio.", href: "/download", action: "Get the Android app" },
  { icon: CalendarDays, screen: "timetable", title: "What’s my next class?", text: "Check today’s day order and room number, then find your building on the Kattankulathur campus map.", href: "/explore", action: "Explore campus" },
  { icon: Library, screen: "notes", title: "Time to revise", text: "Choose a semester and subject to find notes, practice material and previous question papers.", href: "/#sign-in", action: "Sign in to Academia" },
]

export function AboutStory() {
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 44%", "end 44%"] })
  const turn = useTransform(scrollYProgress, [0, 1], [-5, 5])
  useMotionValueEvent(scrollYProgress, "change", value => {
    setActive(Math.min(scenes.length - 1, Math.floor(value * scenes.length)))
  })

  return (
    <>
      <Header />
      <main className="about-story">
        <header>
          <span className="edition-label">About EdutechSRM</span>
          <h1>Built for <em>campus life.</em></h1>
          <p>A student project for SRMIST Kattankulathur, built by Aarav Goel.</p>
        </header>
        <div className="story-columns" ref={track}>
          <div className="story-art" aria-hidden="true">
            <motion.div className="story-phone" style={{ rotate: reduce ? 0 : turn }}>
              {scenes.map(({screen}, index) => (
                <motion.img key={screen} src={"/android-preview/" + screen + ".png"} alt=""
                  initial={false} animate={{ opacity: index === active ? 1 : 0, y: index === active ? 0 : 22 }}
                  transition={{ duration: reduce ? 0 : .18 }} />
              ))}
            </motion.div>
          </div>
          <div className="story-text">
            {scenes.map(({icon: Icon, screen, title, text, action, href}, index) => (
              <article key={screen} data-current={active === index}>
                <motion.div initial={false} animate={{ x: !reduce && active === index ? 9 : 0 }}>
                  <Icon size={22}/><h2>{title}</h2>
                  <p>{text}</p>
                  <a href={href}>{action}<ArrowUpRight size={16}/></a>
                </motion.div>
              </article>
            ))}
          </div>
        </div>
        <a className="story-signature" href="/contact">
          <img src="/aarav_goel.jpg" alt="" width={46} height={46}/>
          Meet the developer <ArrowUpRight size={20}/>
        </a>
      </main>
      <PublicFooter />
    </>
  )
}

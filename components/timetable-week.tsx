"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUpRight, ChevronLeft, ChevronRight, Sunrise, Sunset, Check, Coffee, ChevronDown, X } from "lucide-react"
import { clockLabel, TIME_SLOTS } from "@/lib/today-plan"
import { classRecord } from "@/lib/class-record"
import { useAuth } from "@/lib/auth-context"
import { useStudentPortal } from "@/lib/student-portal-context"
import { SubjectResourcesLink } from "./subject-resources-link"
import { FacultyLink } from "./faculty-link"
import { getCoveredHoursForClass } from "@/lib/custom-planner"
import styles from "./timetable-week.module.css"

type Lesson = {
  name: string
  code: string
  room?: string
  faculty?: string
  slot?: string
  type?: string
  hour: number
  start: number
  end: number
  credits?: number
  startTime?: string
  endTime?: string
  custom?: boolean
}
type Day = {
  date: string
  shortDay: string
  dayName: string
  dayNum: number
  month: string
  isToday: boolean
  isWeekend: boolean
  order?: number
  holiday?: string
  lessons: Lesson[]
}
type Props = {
  days: Day[]
  mode: "list" | "week" | "today"
  shift?: (weeks:number)=>void
  openDay?: (index:number)=>void
  today?: ()=>void
}


export function TimetableWeek({days,mode,shift,openDay,today}:Props) {
  const [selection,select] = useState<{lesson:Lesson;day:Day} | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [now,setNow] = useState(()=>new Date())
  const [expanded,setExpanded] = useState("")
  const single = mode==="today"
  const minutes = now.getHours()*60+now.getMinutes()
  const first = days[0], last = days[6]
  const todayIndex = days.findIndex(day=>day.isToday)
  const grid = mode==="week"
  const [visible,setVisible] = useState([0,1])
  const count = days.reduce((sum,day)=>sum+day.lessons.length,0)

  useEffect(()=>{
    let timer: ReturnType<typeof setTimeout>
    function tick(){
      clearTimeout(timer)
      const date=new Date()
      setNow(date)
      timer=setTimeout(tick,60000-date.getSeconds()*1000-date.getMilliseconds())
    }
    tick()
    document.addEventListener("visibilitychange",tick)
    return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",tick)}
  },[])
  useEffect(()=>{
    if(selection) dialog.current?.showModal()
  },[selection])
  useEffect(()=>{
    const el = scroller.current
    if(!el) return
    const column = el.querySelector("thead th:nth-child(2)")
    if(!column) return
    const align = () => {
      const width=column.getBoundingClientRect().width
      el.scrollLeft = Math.max(0,todayIndex)*width
      trackDays(el)
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(el)
    return ()=>observer.disconnect()
  },[first.date,todayIndex,grid])

  function trackDays(el:HTMLDivElement) {
    const width=el.querySelector("thead th:nth-child(2)")?.getBoundingClientRect().width
    if(!width) return
    const start=Math.round(el.scrollLeft/width)
    setVisible([start,start+Math.round((el.clientWidth-70)/width)])
  }

  function lessonButton(day:Day,lesson:Lesson,index:number) {
    const live = day.isToday && lesson.start<=minutes && minutes<lesson.end
    const done = day.isToday && minutes>=lesson.end
    const lab = /lab|practical/i.test(lesson.type || "")
    const time = clockLabel(lesson.start)+" – "+clockLabel(lesson.end)
    return <button key={index} className={styles.lesson} data-finished={done} data-live={live} data-lab={lab}
      onClick={()=>select({day,lesson})} aria-label={[lesson.name,time,lesson.slot && "Slot "+lesson.slot,lesson.room,lesson.type].filter(Boolean).join(", ")}>
      {!grid && <span className={styles.time}>{clockLabel(lesson.start)}<small>{clockLabel(lesson.end)}</small></span>}
      <span className={styles.course}>
        {(single || live || lesson.slot) && <b>{[live?"Now":single && done?"Finished":"",lesson.slot && "Slot "+lesson.slot,single && lesson.code,single && (lesson.custom?"Personal":lesson.type)].filter(Boolean).join(" · ")}</b>}
        {grid && done && <Check size={14} aria-label="Finished"/>}
        <strong>{lesson.name || lesson.code}</strong>
        <small>{[lesson.room,single && lesson.faculty,mode==="list" && lesson.code,mode==="list" && lesson.type].filter(Boolean).join(" · ")}</small>
      </span>
      {!grid && <ChevronRight size={16}/>}
    </button>
  }

  function dayHeader(day:Day,index:number) {
    return <button className={styles.day} onClick={()=>openDay?.(index)} aria-label={"Open "+day.dayName+" "+day.dayNum+" "+day.month}>
      <strong>{grid?day.shortDay:day.dayName} {day.dayNum}</strong>
      {day.isToday && <b>Today</b>}
      {day.order && !day.holiday ? <small>{grid?"DO ":"Day order "}{day.order}</small>:null}
      {!grid && <ArrowUpRight size={16}/>}
    </button>
  }
  function freeDay(day:Day,index:number) {
    return <button className={styles.free} onClick={()=>openDay?.(index)} data-holiday={!!day.holiday}>
      {day.holiday ? <><Sunrise size={24} aria-hidden/><span><b>Holiday</b>{day.holiday}</span></>
        : day.isWeekend?"Weekend":"No classes"}
    </button>
  }

  function rows(day:Day){
    if(!day.isToday) return day.lessons.map((lesson,i)=>lessonButton(day,lesson,i))
    const finished=day.lessons.filter(l=>l.end<=minutes).length
    const key=day.date+"-"+finished
    const show=key===expanded
    const messages=["Bag zipped. Group chat unmuted.","Last bell. Chai at Java Green?","Campus marathon complete. Feet up.","That’s a wrap. Go catch the sunset.","Books closed. Playlist on.","No more slots. The evening’s yours.","You made it. Time for a well-earned nap."]
    let previousEnd=0
    return <>
      {finished>0 && finished===day.lessons.length && <div className={styles.wrap} role="status">
        <Sunset size={36}/><div><b>Classes finished</b><strong>{messages[now.getDate()%messages.length]}</strong></div>
      </div>}
      {finished>0 && <button className={styles.history} onClick={()=>setExpanded(show?"":key)} aria-expanded={show}>
        <Check size={16}/>{show?"Hide":"Show"} {finished} finished {finished===1?"class":"classes"}<ChevronDown size={16}/>
      </button>}
      {day.lessons.map((lesson,i)=>{
        const gap=lesson.start-previousEnd
        const onBreak=i>0 && previousEnd<=minutes && minutes<lesson.start
        previousEnd=Math.max(previousEnd,lesson.end)
        if(lesson.end<=minutes && !show) return null
        return <div key={i}>
          {i>0 && gap>0 && (onBreak || (gap>=10 && (minutes<lesson.start || show))) &&
            <div className={styles.breakRow} data-active={onBreak}>
              <Coffee size={17}/>{onBreak?<>Break · {lesson.start-minutes} min left<small>Back at {clockLabel(lesson.start)}</small></>:gap+" min break"}
            </div>}
          {lessonButton(day,lesson,i)}
        </div>
      })}
    </>
  }

  return <section className={styles.week} aria-label={single?"Daily timetable":grid?"Weekly timetable grid":"Weekly class list"}>
    {single ? <div className={styles.timeline}>{rows(first)}</div> : <>
    <header className={styles.toolbar}>
      <button onClick={()=>shift?.(-1)} aria-label="Previous week"><ChevronLeft size={18}/></button>
      <div aria-live="polite"><h2>{first.dayNum} {first.month} – {last.dayNum} {last.month}</h2>
        <small>{count} {count===1?"class":"classes"} this week</small>
      </div>
      {todayIndex<0 && <button onClick={today}>Today</button>}
      <button onClick={()=>shift?.(1)} aria-label="Next week"><ChevronRight size={18}/></button>
    </header>
    {!grid ? <div className={styles.list} key={first.date}>
      {days.map((day,i)=><article key={day.date} data-today={day.isToday}>
        {dayHeader(day,i)}
        {day.lessons.length ? rows(day):freeDay(day,i)}
      </article>)}
    </div> : <>
      <div className={styles.jump} aria-label="Jump to day">
        {days.map((day,i)=><button key={day.date} aria-pressed={i>=visible[0] && i<visible[1]}
          onClick={()=>{
            const el=scroller.current
            if(el) el.scrollTo({left:i*(el.querySelector("thead th:nth-child(2)")?.getBoundingClientRect().width || 0),
              behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})
          }}>{day.shortDay}</button>)}
      </div>
      <div key={first.date} className={styles.scroller} ref={scroller} tabIndex={0} role="region" aria-label="Class times by day"
        onScroll={e=>trackDays(e.currentTarget)}>
        <table>
          <thead><tr><th scope="col">Time slot</th>{days.map((day,i)=>
            <th key={day.date} scope="col" data-today={day.isToday}>{dayHeader(day,i)}</th>)}</tr></thead>
          <tbody>{TIME_SLOTS.map((slot,j)=><tr key={slot.hour}>
            <th scope="row">{slot.short}{slot.hour<6?" am":" pm"}<small>{slot.time.split(" - ")[1]}{slot.hour<5?" am":" pm"}</small></th>
            {days.map((day,i)=>{
              if(!day.lessons.length) return j===0?<td key={day.date} rowSpan={TIME_SLOTS.length} className={styles.empty}>{freeDay(day,i)}</td>:null
              const entries=day.lessons.filter(l=>l.custom && l.startTime && l.endTime ? getCoveredHoursForClass(l.startTime,l.endTime).includes(slot.hour) || l.hour===slot.hour : l.hour===slot.hour)
              return <td key={day.date} data-today={day.isToday}>{entries.map((lesson,k)=>lessonButton(day,lesson,k))}</td>
            })}
          </tr>)}</tbody>
        </table>
      </div>
    </>}
    </>}
    <dialog ref={dialog} className={styles.details} aria-labelledby="lesson-name" onClose={()=>select(null)}
      onClick={e=>{if(e.target===e.currentTarget) dialog.current?.close()}}>
      {selection && <div>
        <button aria-label="Close class details" onClick={()=>dialog.current?.close()}><X size={18}/></button>
        <b>{selection.day.dayName} · {selection.day.dayNum} {selection.day.month} · {selection.lesson.code}</b>
        <h2 id="lesson-name">{selection.lesson.name || selection.lesson.code}</h2>
        <p>{clockLabel(selection.lesson.start)} – {clockLabel(selection.lesson.end)}</p>
        <ClassRecord lesson={selection.lesson}/>
      </div>}
    </dialog>
  </section>
}

function ClassRecord({lesson}:{lesson:Lesson}) {
  const {attendance,marks}=useAuth()
  const {portalData}=useStudentPortal()
  const {attended,total,tests,graded,score,max}=classRecord(lesson,attendance,marks,portalData)
  return <>
    <div className={styles.meta}>{[lesson.room,lesson.slot && "Slot "+lesson.slot,lesson.type,lesson.credits!=null && lesson.credits+" cr"].filter(Boolean).map((v,i)=><span key={i}>{v}</span>)}</div>
    <div className={styles.professor}>
      <div><small>Professor</small><strong>{lesson.faculty || "Not assigned"}</strong></div>
      {!lesson.custom && <FacultyLink name={lesson.faculty}/>}
    </div>
    {!lesson.custom && <>
      <SubjectResourcesLink name={lesson.name}/>
      <div className={styles.stats}>
        <div><small>Attendance</small><strong>{total?Math.round(100*attended/total)+"%":"Unavailable"}</strong>
          {total>0 && <small>{attended} of {total} attended</small>}</div>
        <div><small>Internal marks</small><strong>{max && score!=null?score+" / "+max:"Unavailable"}</strong>
          {tests.length>0 && <small>{graded} of {tests.length} graded</small>}</div>
      </div>
      <dl>{tests.map((t,i)=><div key={i}><dt>{t.test}</dt><dd>{t.scored??"Pending"} / {t.max}</dd></div>)}</dl>
    </>}
  </>
}

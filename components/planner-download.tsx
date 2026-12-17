"use client"

import { useEffect, useRef, useState } from "react"
import { Download, X } from "lucide-react"
import { getCoveredHoursForClass } from "@/lib/custom-planner"
import { clockLabel, TIME_SLOTS } from "@/lib/today-plan"
import styles from "./timetable-week.module.css"

type Group = {
  title:string
  lessons:{hour:number;startTime?:string;endTime?:string;name:string;code:string;start:number;end:number;room?:string;type?:string;slot?:string;custom?:boolean}[]
}

function renderPlanner(canvas:HTMLCanvasElement,groups:Group[]){
  const ctx=canvas.getContext("2d")
  if(!ctx) throw Error("Canvas unavailable")
  const css=getComputedStyle(document.body)
  const color=(key:string)=>css.getPropertyValue("--"+key).trim()
  const ink=color("text-primary"), muted=color("text-muted"), paper=color("canvas")
  const panel=color("surface"), accent=color("signal"), secondary=color("echo")
  const family=css.fontFamily
  const width=272, outside=30, gap=9, timeWidth=112
  const full=2*outside+timeWidth+groups.length*(width+gap)
  const draws:(()=>void)[]=[]
  function box(x:number,y:number,w:number,h:number,fill:string,r=14){
    draws.push(()=>{
      ctx!.fillStyle=fill
      ctx!.beginPath()
      ctx!.roundRect(x,y,w,h,r)
      ctx!.fill()
    })
  }
  function label(value:string,x:number,y:number,w:number,size:number,tone:string,weight=650){
    const font=weight+" "+size+"px "+family
    ctx!.font=font
    let line=""
    const lines:string[]=[]
    for(const word of value.split(/\s+/)){
      if(line && ctx!.measureText(line+" "+word).width>w){lines.push(line);line=""}
      line+=(line?" ":"")+word
    }
    if(line) lines.push(line)
    const step=Math.ceil(size*1.32)
    draws.push(()=>{
      ctx!.fillStyle=tone
      ctx!.font=font
      lines.forEach((l,i)=>ctx!.fillText(l,x,y+i*step,w))
    })
    return lines.length*step
  }
  for(let i=0;i<3;i++) box(outside+i*8,28,5,15,accent,1)
  label("edutechsrm",outside+30,25,180,16,accent,800)
  label("My",outside,54,70,40,ink,820)
  draws.push(()=>{
    ctx.font="italic 45px Georgia, serif"
    ctx.fillStyle=secondary
    ctx.fillText("planner",outside+69,51)
  })
  label("DAY ORDERS   /   01 – 05",full-outside-210,68,210,16,muted,750)
  const column=(i:number)=>outside+timeWidth+gap+(width+gap)*i
  label("TIME SLOT",outside+12,135,95,14,muted,750)
  groups.forEach((group,i)=>{
    const x=column(i)
    box(x,116,width,58,panel,10)
    label(group.title,x+16,132,width-70,20,ink,780)
    for(let j=0;j<3;j++)box(x+width-42+j*7,137,4,15,accent,1)
  })
  let top=184
  TIME_SLOTS.forEach(slot=>{
    const begin=draws.length
    const [from,to]=slot.time.split(" - ")
    label(from+(slot.hour<6?" am":" pm"),outside+12,top+21,100,18,ink,750)
    label(to+(slot.hour<5?" am":" pm"),outside+12,top+48,95,15,muted)
    let bottom=top+88
    groups.forEach((group,i)=>{
      const x=column(i)
      const lessons=group.lessons.filter(l=>l.hour===slot.hour || (l.custom && l.startTime && l.endTime && getCoveredHoursForClass(l.startTime,l.endTime).includes(slot.hour)))
      let y=top+10
      lessons.forEach(l=>{
        const tone=l.custom || /practical|^lab$/i.test(l.type||"") ? secondary:accent
        const start=y
        const content=width-32
        const tag=l.slot ? "Slot "+l.slot : l.custom ? "Personal" : ""
        if(tag){
          ctx.font="800 15px "+family
          const badge=Math.min(content,Math.ceil(ctx.measureText(tag).width)+18)
          box(x+19,y,badge,24,tone,5)
          label(tag,x+28,y+2,badge-18,15,paper,800)
          if(l.code && content-badge>112) label(l.code,x+29+badge,y+4,content-badge-10,13,muted,650)
          y+=30
          if(l.code && content-badge<=112) y+=label(l.code,x+19,y,content,13,muted)+2
        } else if(l.code) y+=label(l.code,x+19,y,content,13,tone,750)+2
        y+=label(l.name || l.code || "Class",x+19,y,content,17,ink,720)+3
        const time=l.custom ? clockLabel(l.start)+" – "+clockLabel(l.end):""
        y+=label([l.room,time].filter(Boolean).join(" · "),x+19,y,content,14,muted,550)
        box(x+8,start,3,y-start,tone,2)
        y+=12
      })
      bottom=Math.max(bottom,y)
    })
    const foreground=draws.splice(begin)
    groups.forEach((_,i)=>box(column(i),top,width,bottom-top,panel,9))
    draws.push(...foreground)
    top=bottom+gap
  })
  const footer=top+12
  label("SRMIST   /   Kattankulathur",outside,footer,300,14,muted)
  label("edutechsrm.in",full-outside-105,footer,105,14,accent)
  const height=footer+44
  const scale=Math.min(2,8000/height,Math.sqrt(15000000/(full*height)))
  canvas.width=Math.ceil(full*scale)
  canvas.height=Math.ceil(height*scale)
  ctx.scale(scale,scale)
  ctx.fillStyle=paper
  ctx.fillRect(0,0,full+1,height+1)
  ctx.textBaseline="top"
  draws.forEach(draw=>draw())
}

export function PlannerDownload({groups,close}:{groups:Group[];close:()=>void}){
  const [zoom,setZoom]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{dialog.current?.showModal()},[])
  useEffect(()=>{
    setFailed(false)
    try {renderPlanner(canvas.current!,groups)}
    catch {setFailed(true)}
  },[groups])
  function save(){
    const node=canvas.current!
    const name="edutechsrm-day-orders.png"
    const android=(window as Window & {Android?:{saveFile:(url:string,name:string)=>void}}).Android
    if(android?.saveFile) return android.saveFile(node.toDataURL("image/png"),name)
    node.toBlob(blob=>{
      if(!blob){setFailed(true);return}
      const link=document.createElement("a")
      link.href=URL.createObjectURL(blob)
      link.download=name
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    })
  }
  return <dialog className={styles.download} ref={dialog} onClose={close} aria-labelledby="planner-heading"
    onClick={e=>{if(e.target===e.currentTarget) dialog.current?.close()}}>
    <div>
      <header><h2 id="planner-heading">Day order planner</h2><button aria-label="Close preview" onClick={()=>dialog.current?.close()}><X size={19}/></button></header>
      <button className={styles.zoom} onClick={()=>setZoom(!zoom)}>{zoom?"Fit to screen":"Zoom in"}</button>
      <div className={styles.preview} data-zoom={zoom}><canvas ref={canvas} aria-label="Day orders 1 to 5 planner preview"/></div>
      {failed && <p role="alert">Couldn’t create this image. Please try again.</p>}
      <button className={styles.save} onClick={save} disabled={failed}><Download size={18}/>Download PNG</button>
    </div>
  </dialog>
}

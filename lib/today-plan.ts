export const TIME_SLOTS = [
  { hour: 1,  time: "08:00 - 08:50", short: "8:00"  },
  { hour: 2,  time: "08:50 - 09:40", short: "8:50"  },
  { hour: 3,  time: "09:45 - 10:35", short: "9:45"  },
  { hour: 4,  time: "10:40 - 11:30", short: "10:40" },
  { hour: 5,  time: "11:35 - 12:25", short: "11:35" },
  { hour: 6,  time: "12:30 - 01:20", short: "12:30" },
  { hour: 7,  time: "01:25 - 02:15", short: "1:25"  },
  { hour: 8,  time: "02:20 - 03:10", short: "2:20"  },
  { hour: 9,  time: "03:10 - 04:00", short: "3:10"  },
  { hour: 10, time: "04:00 - 04:50", short: "4:00"  },
  { hour: 11, time: "04:50 - 05:30", short: "4:50"  },
  { hour: 12, time: "05:30 - 06:10", short: "5:30"  },
]

type Lesson = { name:string; code:string; room:string; time:string; date:string; day_order:number; hour:number }
type Extra = {name:string; code:string; room:string; startTime:string; endTime:string}

function minutes(value:string, campus:boolean) {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i)
  if (!match) return NaN
  const [,h,m,period] = match
  let hour = Number(h)
  if (hour > 23 || Number(m)>59) return NaN
  if (period) hour = hour%12 + (period.toLowerCase()==="pm" ? 12 : 0)
  else if (campus && hour < 7) hour += 12
  return hour*60 + Number(m)
}

export function clockLabel(value:number) {
  const hour = Math.floor(value/60)
  return (hour%12 || 12)+":"+String(value%60).padStart(2,"0")+(hour>=12?" pm":" am")
}

export function planForDate(timetable:Lesson[], date:string, dayOrder:number|undefined, extras:Extra[]) {
  const dated = timetable.filter(slot=>slot.date===date)
  const regular = dated.length || !dayOrder ? dated : timetable.filter(slot=>slot.day_order===dayOrder)
  const seen = new Set<string>()
  const classes = regular.flatMap(slot=>{
    const [from,to] = (TIME_SLOTS.find(s=>s.hour===slot.hour)?.time || slot.time || "").split(/[-–—]/)
    const start = minutes(from || "",true), end = minutes(to || "",true)
    const id = JSON.stringify([slot.code,slot.name,start,end])
    if (seen.has(id) || !(start<end)) return []
    seen.add(id)
    return [{name:slot.name || slot.code,room:slot.room,start,end}]
  })
  for (const slot of extras) {
    const start = minutes(slot.startTime,false), end = minutes(slot.endTime,false)
    if(start<end) classes.push({name:slot.name || slot.code,room:slot.room,start,end})
  }
  return classes.sort((a,b)=>a.start-b.start)
}

export function planAt(classes:ReturnType<typeof planForDate>, now:number, holiday?:string) {
  if(!classes.length) return {title:holiday || "", rows:[], state:holiday?"holiday":"empty"}
  if(now<classes[0].start) return {title:"Today’s classes", rows:classes, state:"morning"}
  const current = classes.filter(c=>c.start<=now && now<c.end)
  const next = classes.find(c=>c.start>now)
  if(current.length) return {title:"In class", rows:next?[...current,next]:current, state:"live"}
  if(next) return {title:"Break until "+clockLabel(next.start), rows:[next], state:"break"}
  return {title:"Classes finished", rows:[], state:"done"}
}

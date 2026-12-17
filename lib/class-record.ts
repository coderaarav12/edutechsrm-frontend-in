import type { SRMAttendance, SRMMarks } from "./srm-api"
import type { PortalAttendanceRow, InternalMarkRow } from "./student-portal-context"

type Subject = { code:string; slot?:string; type?:string; custom?:boolean }

export function classRecord(lesson:Subject, attendance:SRMAttendance[], marks:SRMMarks[],
  portalData?:{attendance?:PortalAttendanceRow[];internalMarks?:InternalMarkRow[]}|null) {
  const normalized=(code?:string)=>code?.trim().toUpperCase()
  const matches=(record:{code:string})=>!lesson.custom && !!lesson.code && normalized(record.code)===normalized(lesson.code)
  const kind=/^P\d/i.test(lesson.slot||"") || /practical|^lab$/i.test(lesson.type||"") ? "Practical" : "Theory"
  const categoryMatches=(type?:string)=>!type || (/practical|^lab$/i.test(type)?"Practical":"Theory")===kind
  const records=attendance.filter(matches).filter(r=>categoryMatches(r.category))
  const candidates=records.length ? records : portalData?.attendance?.filter(matches).filter(r=>categoryMatches(r.category)) || []
  const bySlot=candidates.filter(r=>lesson.slot && r.slot===lesson.slot)
  const rows=bySlot.length?bySlot:candidates
  const total=rows.reduce((sum,r)=>sum+r.total,0)
  const attended=rows.reduce((sum,r)=>sum+r.attended,0)
  const subjectMarks=marks.filter(matches)
  const mark=subjectMarks.find(m=>m.courseType && categoryMatches(m.courseType)) ??
    (subjectMarks.length===1 && !subjectMarks[0].courseType ? subjectMarks[0]:undefined)
  const internal=subjectMarks.length ? undefined : portalData?.internalMarks?.find(matches)
  const tests=mark?.tests?.length ? mark.tests : mark ? [
    {test:"Test 1",scored:mark.test1,max:mark.test1_max},
    {test:"Test 2",scored:mark.test2,max:mark.test2_max},
    {test:"Test 3",scored:mark.test3,max:mark.test3_max},
  ].filter(t=>t.max>0) : internal?.components?.map(c=>({test:c.title,scored:c.markObtained,max:c.maxMark})) || []
  const scored=tests.filter(t=>t.scored!=null && t.max>0)
  const max=mark?.maxTotal || internal?.maxMark || scored.reduce((sum,t)=>sum+Number(t.max),0)
  const score=mark?.maxTotal && (!tests.length || scored.length) ? mark.total : internal?.maxMark ? internal.markObtained :
    scored.length ? scored.reduce((sum,t)=>sum+Number(t.scored),0) : null
  return {attended,total,tests,graded:scored.length,score,max}
}

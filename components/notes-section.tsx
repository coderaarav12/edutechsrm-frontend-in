"use client"

import { PageTitle } from "./page-title"
import styles from "./notes-library.module.css"
import { useState, useMemo } from "react"
import { AnimatePresence } from "framer-motion"
import { FileText, BookOpen, ChevronRight, ArrowUpRight } from "lucide-react"
import { BranchSyllabus } from "@/components/branch-syllabus"
import { NOTES_DATA } from "@/lib/notes-data"
import { useAuth } from "@/lib/auth-context"
import { DriveViewer } from "@/components/drive-viewer"


function categorizeItems(notes: { title: string; url: string }[], pyqs: { title: string; url: string }[]) {
  const studyNotes = [...notes]
  const prevPyqs: { title: string; url: string }[] = []
  const practiceMaterials: { title: string; url: string }[] = []

  pyqs.forEach(item => {
    if (item.title.startsWith("PYQ")) {
      prevPyqs.push(item)
    } else {
      practiceMaterials.push(item)
    }
  })

  prevPyqs.sort((a, b) => {
    const yearA = parseInt(a.title.match(/\b(20\d{2})\b/)?.[1] || "0")
    const yearB = parseInt(b.title.match(/\b(20\d{2})\b/)?.[1] || "0")
    return yearB - yearA
  })

  return { studyNotes, prevPyqs, practiceMaterials }
}

export function NotesSection() {
  const { user } = useAuth()
  const userSem = user?.semester ? Number(user.semester) : null
  const [initial] = useState(() => {
    if (typeof window === "undefined") return null
    const params = new URLSearchParams(window.location.search)
    const semester = Number(params.get("semester"))
    const subject = NOTES_DATA.find(s => s.semester === semester)?.subjects.find(s => s.name === params.get("subject"))
    return subject ? {semester, name: subject.name} : null
  })
  const [selectedSem, setSelectedSem] = useState<number | null>(initial?.semester ?? null)
  const [selectedSubject, setSelectedSubject] = useState<string | null>(initial?.name ?? null)
  const [driveViewer, setDriveViewer] = useState<{ url: string; title: string } | null>(null)
  const [showBranchwise, setShowBranchwise] = useState(false)

  const semData = NOTES_DATA.find(s => s.semester === selectedSem) || null
  const subjectData = semData?.subjects.find(s => s.name === selectedSubject) || null
  const totalSubjects = NOTES_DATA.reduce((sum, sem) => sum + sem.subjects.length, 0)

  const categorized = useMemo(() => subjectData ? categorizeItems(subjectData.notes, subjectData.pyqs) : null, [subjectData])


  const sections = categorized ? [
    { label: "Study notes", files: categorized.studyNotes },
    { label: "Previous year papers", files: categorized.prevPyqs },
    { label: "Practice material", files: categorized.practiceMaterials },
  ].filter(section => section.files.length) : []

  function openSemester(semester: number | null) {
    setSelectedSubject(null)
    setSelectedSem(semester)
    window.scrollTo({top: 0, behavior: "instant"})
  }

  return <div className={styles.library}>
    <div className="section-intro flex justify-between items-start mb-8">
      <div>
        <PageTitle page="notes" label="Academics">Notes <em>&amp; PYQs</em></PageTitle>
        <p className="text-zinc-500 text-[11px] mt-1 font-medium">{totalSubjects} subjects across {NOTES_DATA.length} semesters</p>
      </div>
    </div>
    {semData && <>
      <nav className={styles.crumb} aria-label="Library location">
        <button onClick={() => openSemester(null)}>All semesters</button>
        {subjectData && <><ChevronRight size={14}/><button onClick={() => openSemester(selectedSem)}>Semester {selectedSem}</button></>}
      </nav>
      <header className={styles.heading}>
        <h2>{subjectData?.name || "Semester " + selectedSem}</h2>
        <p>{subjectData ? sections.map(s => s.files.length + " " + s.label.toLowerCase()).join(" \u00b7 ") || "No files available yet" : semData.subjects.length + " subjects"}</p>
      </header>
    </>}
    {!semData && <>
      <div className={styles.switcher}>
        <button aria-pressed={!showBranchwise} onClick={() => setShowBranchwise(false)}>Semesters</button>
        <button aria-pressed={showBranchwise} onClick={() => setShowBranchwise(true)}>Branch syllabus</button>
      </div>
      {showBranchwise ? <BranchSyllabus/> : <div className={styles.volumes}>
        {NOTES_DATA.map(sem => <button key={sem.semester} onClick={() => openSemester(sem.semester)}>
          <span>Semester</span><strong>{String(sem.semester).padStart(2,"0")}</strong>
          <small>{sem.subjects.length} subjects{userSem === sem.semester && " \u00b7 Current"}</small><ArrowUpRight size={18}/>
        </button>)}
      </div>}
    </>}
    {semData && !subjectData && <div className={styles.index}>
      {semData.subjects.map(sub => {
        const papers = sub.pyqs.filter(item => item.title.startsWith("PYQ")).length
        const practice = sub.pyqs.length - papers
        return <button key={sub.name} onClick={() => {setSelectedSubject(sub.name); window.scrollTo({top:0,behavior:"instant"})}}>
          <strong>{sub.name}</strong>
          <small>{sub.notes.length > 0 && <span><FileText size={14}/>{sub.notes.length} notes</span>}
            {papers > 0 && <span><BookOpen size={14}/>{papers} PYQs</span>}
            {practice > 0 && <span>{practice} practice</span>}
            {!sub.notes.length && !sub.pyqs.length && "No files yet"}</small>
          <ChevronRight size={18}/>
        </button>
      })}
    </div>}
    {subjectData && <div className={styles.shelves}>
      {sections.map(({label, files}) => <section key={label}>
        <h2>{label}<small>{files.length}</small></h2>
        {files.map(item => <button key={item.url + item.title} onClick={() => setDriveViewer(item)}>
          <span>{item.title}</span><ArrowUpRight size={16}/>
        </button>)}
      </section>)}
    </div>}
    <AnimatePresence>{driveViewer && <DriveViewer {...driveViewer} onClose={() => setDriveViewer(null)}/>}</AnimatePresence>
  </div>
}

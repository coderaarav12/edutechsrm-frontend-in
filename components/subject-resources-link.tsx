"use client"

import { BookOpen, ArrowUpRight } from "lucide-react"
import { useAppContext } from "@/app/app/layout"
import { useAuth } from "@/lib/auth-context"
import { findSubjectResources } from "@/lib/subject-resources"

export function SubjectResourcesLink({ name }: { name: string }) {
  const { navigate } = useAppContext()
  const { user } = useAuth()
  const match = findSubjectResources(name, Number(user?.semester))
  if (!match || !match.subject.notes.length && !match.subject.pyqs.length) {
    return <small className="subject-resources-empty">No study materials mapped yet</small>
  }
  const query = new URLSearchParams({ tab: "notes", semester: String(match.semester), subject: match.subject.name })
  return <a className="subject-resources-link" href={"/app?" + query} aria-label={"Open notes and PYQs for " + name}
    onClick={event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      event.currentTarget.closest("dialog")?.close()
      navigate("notes", query)
    }}>
    <BookOpen size={16} aria-hidden/> Notes &amp; PYQs <ArrowUpRight size={15} aria-hidden/>
  </a>
}

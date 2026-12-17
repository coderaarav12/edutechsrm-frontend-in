"use client"

import { ArrowUpRight } from "lucide-react"

export function FacultyLink({name,email}:{name?:string;email?:string}) {
  const id=name?.match(/\((\d{4,})\s*\)?\s*$/)?.[1]
  const query=email?.trim() || id || name?.replace(/\s*\([^)]*\)?$/, "").trim()
  if(!query || /^(n\/a|not (available|assigned|allotted)|tba|-)$/i.test(query)) return null
  return <a className="faculty-lookup" href={"/faculty?q="+encodeURIComponent(query)}
    target="_blank" rel="noopener noreferrer" aria-label={"Find "+(name || email)+" in Faculty Finder (new tab)"}>
    Faculty Finder <ArrowUpRight size={15} aria-hidden/>
  </a>
}

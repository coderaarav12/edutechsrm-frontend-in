import { NOTES_DATA } from "./notes-data"

function subjectKey(title: string) {
  return title.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ")
    .trim().split(/\s+/).map(word => ({ algorithms: "algorithm", fundamentals: "fundamental", thoery: "theory" }[word] || word)).join(" ")
}

const catalog = NOTES_DATA.flatMap(({ semester, subjects }) => subjects.map(subject => {
  const title = subject.name.replace(/\s*\(([A-Z0-9]+)\)$/i, "")
  const alias = subject.name.match(/\(([A-Z0-9]+)\)$/i)?.[1]
  return { semester, subject, keys: [subject.name, title, alias || ""].filter(Boolean).map(subjectKey) }
}))

export function findSubjectResources(name: string, semester?: number) {
  const key = subjectKey(name)
  const matches = catalog.filter(entry => entry.keys.includes(key))
  return matches.find(entry => entry.semester === semester) || (matches.length === 1 ? matches[0] : undefined)
}

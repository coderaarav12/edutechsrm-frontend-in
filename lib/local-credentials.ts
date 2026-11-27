export interface LocalSrmCredentials {
  email: string
  password: string
}

const ACADEMIA_CREDENTIALS_KEY = "edutechsrm_academia_credentials_v1"

export function normalizeSrmEmail(value: string): string {
  const trimmed = value.trim().toLowerCase()
  const username = trimmed.split("@")[0]
  return `${username}@srmist.edu.in`
}

export function saveAcademiaCredentials(email: string, password: string): void {
  if (typeof window === "undefined" || !email.trim() || !password) return
  try {
    const credentials: LocalSrmCredentials = { email: normalizeSrmEmail(email), password }
    window.localStorage.setItem(ACADEMIA_CREDENTIALS_KEY, JSON.stringify(credentials))
  } catch {
    // The session can still be used when browser storage is unavailable.
  }
}

export function readAcademiaCredentials(): LocalSrmCredentials | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(ACADEMIA_CREDENTIALS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LocalSrmCredentials>
    if (typeof parsed.email !== "string" || typeof parsed.password !== "string" || !parsed.password) return null
    return { email: normalizeSrmEmail(parsed.email), password: parsed.password }
  } catch {
    return null
  }
}

export function clearAcademiaCredentials(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(ACADEMIA_CREDENTIALS_KEY)
  } catch {}
}

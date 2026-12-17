import type { Metadata } from "next"
import Home from "../page"

export const metadata: Metadata = {
  title: "Home",
  description:
    "Free SRMIST KTR student dashboard — track timetable, attendance, internal marks, CGPA, assignments and academic calendar. Sign in with SRM Academia or download the Android app.",
}

export default function HomePage() {
  return <Home />
}

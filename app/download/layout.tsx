import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Download the Android app",
  description: "Get EdutechSRM for Android on Google Play or add the SRMIST KTR web dashboard to your home screen.",
  alternates: { canonical: "/download" },
}

export default function DownloadLayout({ children }: { children: React.ReactNode }) {
  return children
}

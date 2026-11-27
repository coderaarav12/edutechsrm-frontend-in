import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "edutechsrm privacy policy — SRM credentials are stored in local browser storage on your device until logout, not on edutechsrm servers.",
  openGraph: {
    title: "Privacy Policy | edutechsrm — SRMIST KTR student dashboard",
    description:
      "edutechsrm privacy policy — SRM credentials are stored locally on your device until logout and are not stored on edutechsrm servers.",
  },
}

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

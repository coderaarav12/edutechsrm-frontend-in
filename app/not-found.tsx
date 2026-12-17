import Link from "next/link"
import { ArrowLeft, Map } from "lucide-react"
import styles from "./not-found.module.css"

function Compass() {
  return (
    <svg className={styles.art} viewBox="0 0 640 262" aria-hidden="true" fill="none">
      <defs>
        <path id="lost-four" fill="currentColor" fillRule="evenodd"
          d="M0 118 83 0H151V114H176V153H151V196H102V153H0ZM47 114H103V34Z" />
        <path id="lost-star" d="M0-15Q2-2 15 0Q2 2 0 15Q-2 2-15 0Q-2-2 0-15" fill="var(--signal)" />
      </defs>
      <path className={styles.trail} d="M4 177C-8 244 117 288 200 226S379 48 520 21Q595 7 624 54"
        stroke="var(--signal)" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 10" />
      <use href="#lost-four" x="20" y="33" />
      <use href="#lost-four" x="444" y="33" />
      <g transform="translate(320 131)">
        <circle r="108" fill="var(--surface)" stroke="var(--echo)" strokeWidth="6" />
        <g stroke="var(--echo)" strokeWidth="2">
          {Array.from({ length: 60 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 6})`} opacity={i % 5 ? .42 : 1}
              d={i % 5 ? "M0-98v6" : "M0-98v14"} />
          ))}
        </g>
        <circle r="55" stroke="var(--echo)" opacity=".32" strokeDasharray="3 6"/>
        <g className={styles.needle}>
          <path d="M0-81 24 0 0 81-24 0Z" fill="var(--echo)" />
          <path d="M0-81 24 0H-24Z" fill="var(--signal)" />
          <path d="M0-81 24 0 0 81Z" fill="#000" opacity=".18" />
          <circle r="12" fill="var(--surface)" />
          <circle r="5" fill="currentColor" />
        </g>
      </g>
      <g className={styles.spark}><use href="#lost-star" x="41" y="41"/><use href="#lost-star" x="486" y="217"/></g>
    </svg>
  )
}

export default function NotFound() {
  return (
    <main className={styles.page}>
      <svg className={styles.contours} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 21 }, (_, i) => (
          <path key={i} transform={`translate(${i * 15} ${i * 12})`}
            d="M-460 580C-220 460 120 598 11 281S376 188 423-320M480 910C540 497 973 653 826 388S1302 294 1280-182" />
        ))}
      </svg>
      <Link href="/" className={styles.brand}>
        <img src="/edutechsrm-192.png" width="34" height="34" alt="" />edutechsrm
      </Link>
      <section>
        <Compass />
        <h1><span className="sr-only">404. </span>Off the <em>map.</em></h1>
        <p>We couldn’t find this page. Check the address or head back to campus.</p>
        <div className={styles.actions}>
          <Link href="/"><ArrowLeft size={18}/>Back home</Link>
          <Link href="/explore"><Map size={18}/>Campus map</Link>
        </div>
      </section>
    </main>
  )
}

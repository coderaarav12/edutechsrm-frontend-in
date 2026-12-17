"use client"

import { useEffect, useRef } from "react"
import QRCodeStyling from "qr-code-styling"

export function QrCode({ size = 220, data = "https://edutechsrm.in" }: { size?: number; data?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const target = ref.current
    if (!target) return
    const qr = new QRCodeStyling({
      width: 600, height: 600, margin: 6, data,
      type: "svg",
      qrOptions: { errorCorrectionLevel: "M" },
      dotsOptions: { type: "classy", gradient: {
        type: "linear", rotation: Math.PI / 3,
        colorStops: [{offset: 0, color: "#17112e"}, {offset: 1, color: "#44217b"}],
      } },
      cornersSquareOptions: { color: "#47258a", type: "square" },
      cornersDotOptions: { color: "#191433", type: "square" },
      backgroundOptions: { color: "transparent" },
    })
    qr.append(target)
    return () => target.replaceChildren()
  }, [data])
  return <a className="scan-code" href={data} target="_blank" rel="noopener noreferrer"
    aria-label={"Open " + data} style={{ width: size }}>
    <div ref={ref} aria-hidden="true"/>
  </a>
}

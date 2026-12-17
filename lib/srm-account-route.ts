import { fetchDirect } from "@/lib/fetch-direct"
import { NextResponse } from "next/server"
import { validateOrigin } from "@/lib/origin-validator"
import { applySecurityHeaders, stripInternalSecrets } from "@/lib/security"

const backend = process.env.NEXT_PUBLIC_SRM_BACKEND_URL || process.env.SRM_BACKEND_URL || process.env.BACKEND_URL

function failure(status: number, error: string) {
  return applySecurityHeaders(NextResponse.json({ error, detail: error }, { status }))
}

export async function accountRoute(request: Request, action: string) {
  if ((request.headers.has("origin") || request.headers.has("referer")) && !validateOrigin(request)) return failure(403, "Forbidden")
  const token = request.headers.get("x-access-token")?.trim()
  if (!token) return failure(401, "Unauthorized")
  if (!backend) return failure(503, "Backend not configured")
  try {
    const photo = action === "photo"
    const upstream = await fetchDirect(backend.replace(/\/$/, "") + "/api/" + action, {
      method: action === "sync" ? "POST" : "GET",
      headers: { Accept: photo ? "image/*" : "application/json", "x-access-token": token },
      cache: "no-store",
    })
    if (!upstream.ok) {
      return failure(upstream.status, upstream.status === 401 ? "Session expired. Please sign in again." : "Account request failed")
    }
    if (photo) {
      const type = upstream.headers.get("content-type")?.split(";")[0].trim().toLowerCase()
      if (!type || !/^image\/(jpeg|png|webp|avif|gif)$/.test(type)) return failure(502, "Invalid photo")
      return applySecurityHeaders(new NextResponse(upstream.body, { headers: { "Content-Type": type } }))
    }
    return applySecurityHeaders(NextResponse.json(stripInternalSecrets(await upstream.json())))
  } catch {
    return failure(502, "Account service unavailable")
  }
}

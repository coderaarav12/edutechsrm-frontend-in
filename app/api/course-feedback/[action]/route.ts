import { fetchDirect } from "@/lib/fetch-direct"
import { NextRequest, NextResponse } from "next/server"
import { validateOrigin } from "@/lib/origin-validator"
import { applySecurityHeaders } from "@/lib/security"

const actions = ["status", "forms", "open", "preview", "submit", "close"]
const base = process.env.SRM_BACKEND_URL || process.env.NEXT_PUBLIC_SRM_BACKEND_URL || process.env.BACKEND_URL
const path = "/api/course-feedback"
const cookie = "course_form"
const tokenPattern = /^[a-f0-9]{64}\.[a-f0-9]{64}$/
const previewPattern = /^[a-f0-9]{48}$/

function json(data: unknown, status = 200) {
  return applySecurityHeaders(NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } }))
}

export async function POST(req: NextRequest, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params
  if (!actions.includes(action)) return json({error:"unknown_action"},404)
  if (!req.headers.has("origin") || !validateOrigin(req)) return json({error:"forbidden"},403)
  const access = req.headers.get("x-access-token")
  if (!access) return json({error:"academia_expired"},401)
  if (!base) return json({error:"service_unavailable"},503)
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return json({error:"invalid_json"},415)
  const raw = await req.text()
  if (new TextEncoder().encode(raw).length > 65536) return json({error:"invalid_size"},413)
  const data = await Promise.resolve().then(() => JSON.parse(raw)).catch(() => null)
  if (!data || typeof data !== "object" || Array.isArray(data)) return json({error:"invalid_json"},400)

  const headers: Record<string,string> = {"content-type":"application/json","x-access-token":access}
  const [token,previewId,review] = (req.cookies.get(cookie)?.value || "").split(":")
  let payload = {}
  if (action === "open") {
    payload = {username:data.username,password:data.password}
  } else if (["preview","submit","close"].includes(action)) {
    if (!tokenPattern.test(token)) return json({error:"session_expired"},401)
    headers.authorization = "Bearer " + token
    if (action === "preview") payload = {rating:data.rating,ratings:data.ratings,comments:data.comments}
    if (action === "submit") {
      // Prevent another tab or an outdated review from submitting a newer preview.
      if (data.confirm !== true || !review || data.review !== review || !previewPattern.test(previewId))
        return json({error:"confirmed_preview_required"},409)
      payload = {confirm:true,previewId}
    }
  }
  try {
    const response = await fetchDirect(base.replace(/\/$/,"")+path+"/"+action,{
      method:"POST", headers, body:JSON.stringify(payload), cache:"no-store",
    })
    const result = await response.json() as Record<string,unknown>
    if (!response.ok) {
      const fallback = action==="submit" ? "check_academia_before_retry" : response.status===401 ? "academia_expired" : "service_unavailable"
      return json({error:typeof result?.error==="string" && /^[a-z_]{1,64}$/.test(result.error) ? result.error : fallback},response.status)
    }
    // Only the dedicated form cookie carries upstream credentials.
    const output: Record<string,unknown> = {}
    for (const key of ["status","forms","year","round","courses","ratings","heldCommentId","heldDraft","submitted","nextForm","nextStatus","closed"])
      if (key in result) output[key]=result[key]
    let value: string | undefined
    if (action==="open") {
      if(typeof result.token !== "string" || !tokenPattern.test(result.token)) throw Error()
      value=result.token
    } else if(action==="preview") {
      if(typeof result.previewId !== "string" || !previewPattern.test(result.previewId)) throw Error()
      output.review=crypto.randomUUID()
      value=[token,result.previewId,output.review].join(":")
    } else if(action==="submit") {
      if(result.submitted!==true) throw Error()
      value=result.nextStatus==="available" && result.nextForm ? token : ""
    } else if(action==="close") value=""
    const res=json(output)
    if(value!==undefined) res.cookies.set(cookie,value,{
      httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path,maxAge:value?600:0,
    })
    return res
  } catch {
    return json({error:action==="submit"?"check_academia_before_retry":"service_unavailable"},503)
  }
}

import { accountRoute } from "@/lib/srm-account-route"

export async function GET(request: Request) {
  return accountRoute(request, "photo")
}

// Logout clients still issue this idempotent cache-clear request.
export async function DELETE() {
  return Response.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } })
}

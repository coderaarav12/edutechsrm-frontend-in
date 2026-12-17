import { accountRoute } from "@/lib/srm-account-route"

export async function GET(request: Request) {
  return accountRoute(request, "attendance")
}

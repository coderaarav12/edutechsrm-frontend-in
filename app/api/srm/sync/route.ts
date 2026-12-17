import { accountRoute } from "@/lib/srm-account-route"

export async function POST(request: Request) {
  return accountRoute(request, "sync")
}

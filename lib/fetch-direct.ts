// Workers support manual and follow. Never forward credentials to a redirect target.
export async function fetchDirect(url: string, init: RequestInit) {
  const response = await fetch(url, { ...init, redirect: "manual" })
  if (response.status >= 300 && response.status < 400) {
    await response.body?.cancel()
    throw new Error("Unexpected upstream redirect")
  }
  return response
}

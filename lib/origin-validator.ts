export function validateOrigin(request: Request): boolean {
  const origin = request.headers.get("origin")
  const referer = request.headers.get("referer")
  if (origin === null && referer === null) {
    // Native metadata is an origin exception only. Account routes still require a session.
    return request.headers.get("x-client-platform") === "android" &&
      request.headers.get("x-client-app") === "edutechsrm-mobile"
  }
  try {
    const source = new URL(origin ?? referer ?? "")
    if (origin !== null && source.origin !== origin) return false
    if (source.origin === "https://edutechsrm.in" || source.origin === "https://www.edutechsrm.in") return true
    // Next dev normalizes loopback URLs to localhost even for 127.0.0.1.
    const target = new URL(request.url)
    return process.env.NODE_ENV === "development" &&
      ["localhost", "127.0.0.1"].includes(source.hostname) &&
      source.protocol === target.protocol && source.port === target.port &&
      source.host === (request.headers.get("host") || target.host)
  } catch {
    return false
  }
}

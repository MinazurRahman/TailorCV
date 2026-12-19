// The only logger server code may use (ESLint bans console in API, AI and security code).
// It accepts a fixed set of fields, so request bodies, CV text, job text and AI output
// cannot be logged by accident (SECURITY.md 2.2).

export type LogEntry = {
  route: string
  status: number
  durationMs: number
  /** Short hash of the rate-limit key, never the IP or session id itself. */
  key?: string
  code?: string
  cached?: boolean
  provider?: string
}

export function logRequest(entry: LogEntry) {
  const line = {
    at: new Date().toISOString(),
    route: entry.route,
    status: entry.status,
    ms: Math.round(entry.durationMs),
    ...(entry.key ? { key: entry.key.slice(0, 12) } : {}),
    ...(entry.code ? { code: entry.code } : {}),
    ...(entry.cached ? { cached: true } : {}),
    ...(entry.provider ? { provider: entry.provider } : {}),
  }
  // eslint-disable-next-line no-console -- the single, field-restricted log sink
  console.info(JSON.stringify(line))
}

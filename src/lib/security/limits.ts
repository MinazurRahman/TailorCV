// SECURITY.md section 3. Tune here; every protection reads these constants.

export const LIMITS = {
  /** AI routes, per client key (IP and session are limited separately). */
  aiPerMinute: 5,
  aiPerHour: 30,
  /** CV parsing route, per client key. */
  parsePerHour: 10,
  /** Turnstile verification attempts, per IP. */
  sessionPerMinute: 10,
  /** Total AI provider calls per UTC day across all users (global safety valve). */
  aiDailyCap: 500,
} as const

export const AI_SESSION_TTL_SECONDS = 30 * 60
export const AI_REQUEST_TIMEOUT_MS = 30_000
/** The in-flight lock outlives the provider timeout so it is always released or expires. */
export const IN_FLIGHT_LOCK_MS = AI_REQUEST_TIMEOUT_MS + 5_000
export const CIRCUIT = { failures: 3, windowSeconds: 60, openSeconds: 60 } as const
export const ANALYZE_CACHE_TTL_SECONDS = 60 * 60

/** Request body limits, checked before JSON parsing. */
export const BODY_LIMIT_BYTES = {
  session: 4 * 1024,
  analyzeJob: 64 * 1024,
  tailor: 256 * 1024,
  parseCv: 128 * 1024,
  coverLetter: 256 * 1024,
} as const

export const TEXT_LIMITS = { jobChars: 15_000, cvChars: 30_000 } as const

export const MAX_OUTPUT_TOKENS = { analyzeJob: 2_048, tailor: 8_192, parseCv: 8_192, coverLetter: 2_048 } as const

// Typed API errors. Messages follow design.md section 8: say what happened and what to do, no apologies.
// Clients branch on `code`; nothing from the input or the provider is ever echoed back.

export const ERRORS = {
  invalid_request: [400, "The request wasn't valid. Reload the page and try again."],
  text_too_long: [400, "The text is too long. Keep job descriptions under 15,000 characters and CVs under 30,000."],
  verification_required: [401, "Confirm you're a person to continue."],
  verification_failed: [403, "The check didn't pass. Reload the page and try again."],
  forbidden_origin: [403, "This request didn't come from TailorCV. Reload the page and try again."],
  payload_too_large: [413, "The request is too large. Shorten the text and try again."],
  unsupported_media_type: [415, "The request must be sent as JSON. Reload the page and try again."],
  not_a_job: [422, "This doesn't look like a job description. Paste the full job post, including its requirements."],
  not_a_cv: [422, "This doesn't look like a CV. Upload a CV or enter your details manually."],
  rate_limited: [429, "You've made several requests in a short time. Wait a moment, then try again."],
  request_in_progress: [429, "Your previous request is still running. Wait for it to finish, then try again."],
  invalid_output: [502, "The AI returned an answer that couldn't be used. Try again."],
  facts_changed: [502, "The suggestions changed facts such as job titles, employers or dates, so they were discarded. Try again."],
  capacity_reached: [503, "TailorCV has reached its limit for AI requests today. Try again tomorrow."],
  provider_unavailable: [503, "The AI service isn't responding right now. Try again in a minute."],
  ai_disabled: [503, "AI features are switched off for maintenance. Your CVs are still available to edit and export."],
  timeout: [504, "The request took too long. Try again, or shorten the text."],
  server_error: [500, "Something went wrong on our side. Try again in a minute."],
} as const satisfies Record<string, readonly [number, string]>

export type ErrorCode = keyof typeof ERRORS
export type ApiErrorBody = { error: { code: ErrorCode; message: string; retryAfterSeconds?: number } }

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly retryAfterSeconds?: number
  ) {
    super(code)
  }
}

export function errorResponse(code: ErrorCode, retryAfterSeconds?: number): Response {
  const [status, message] = ERRORS[code]
  const body: ApiErrorBody = { error: { code, message, ...(retryAfterSeconds ? { retryAfterSeconds } : {}) } }
  const headers: Record<string, string> = { "Cache-Control": "no-store" }
  if (retryAfterSeconds) headers["Retry-After"] = String(retryAfterSeconds)
  return Response.json(body, { status, headers })
}

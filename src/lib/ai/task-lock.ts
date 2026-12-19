import type { Cv } from "@/lib/schema/cv"

// SECURITY.md 5.5: a cheap check before calling the model, so the endpoints can't be used as a
// general-purpose chatbot. The model can also answer {"error": "not_a_job" | "not_a_cv"}.

const words = (text: string) => text.split(/\s+/).filter(Boolean).length
const signals = (text: string, patterns: RegExp[]) => patterns.filter((p) => p.test(text)).length

const JOB_SIGNALS = [
  /\b(responsibilit|duties|what you('|’)ll do|you will)/i,
  /\b(requirement|qualification|must have|you have|what we('|’)re looking for|we are looking for)/i,
  /\b(experience (with|in)|years of experience|\d\+? years)/i,
  /\b(skills?|knowledge of|proficien|familiar(ity)? with)/i,
  /\b(role|position|job|team|company|about us)\b/i,
  /\b(apply|salary|benefits|remote|hybrid|full[- ]time|part[- ]time|contract)\b/i,
]

const CV_SIGNALS = [
  /\b(experience|employment|work history|career)\b/i,
  /\b(education|university|college|degree|bachelor|master|diploma|school)\b/i,
  /\b(skills|competencies|tools|technologies)\b/i,
  /[\w.+-]+@[\w-]+\.[\w.]+/,
  /\b(19|20)\d{2}\b/,
  /\b(summary|profile|objective|about me)\b/i,
]

export function looksLikeJobDescription(text: string) {
  return words(text) >= 40 && signals(text, JOB_SIGNALS) >= 2
}

export function looksLikeCvText(text: string) {
  return words(text) >= 40 && signals(text, CV_SIGNALS) >= 2
}

/** A structured CV is tailorable when it has some history or a real summary. */
export function hasTailorableContent(cv: Cv) {
  return (
    cv.experience.some((e) => e.title.trim() || e.company.trim()) ||
    cv.education.some((e) => e.institution.trim() || e.degree.trim()) ||
    words(cv.summary) >= 15
  )
}

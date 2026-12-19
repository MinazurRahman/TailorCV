import type { Cv } from "@/lib/schema/cv"
import type { ReviewedChange } from "./schemas"

// A change is addressed by a path built from entry ids, so it still applies after the user
// reorders entries. Used on the server to build the proposal and in the browser to build the
// tailored CV from only the accepted changes.

export type ChangeTarget =
  | { kind: "text"; get: (cv: Cv) => string | undefined; set: (cv: Cv, value: string) => Cv; label: (cv: Cv) => string }
  | { kind: "order"; get: (cv: Cv) => string[] | undefined; set: (cv: Cv, ids: string[]) => Cv; label: (cv: Cv) => string }
  | { kind: "skills"; get: (cv: Cv) => string[] | undefined; set: (cv: Cv, items: string[]) => Cv; label: (cv: Cv) => string }

const title = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(", ")

/** Fields that state facts. Any proposed change to these rejects the whole response. */
export const FACT_PATH = /^(basics\.|certifications\.|experience\.[^.]+\.(title|company|location|start|end|current)$|education\.[^.]+\.(institution|degree|field|start|end|current)$|projects\.[^.]+\.(name|link)$)/

export function resolveTarget(path: string): ChangeTarget | null {
  const p = path.split(".")
  if (path === "summary")
    return { kind: "text", get: (cv) => cv.summary, set: (cv, summary) => ({ ...cv, summary }), label: () => "Summary" }

  if (p[0] === "experience" && p[2] === "bullets") {
    const [, entryId, , bulletId] = p
    const entry = (cv: Cv) => cv.experience.find((e) => e.id === entryId)
    const where = (cv: Cv) => `Experience › ${title(entry(cv)?.title ?? "", entry(cv)?.company ?? "") || "Untitled role"}`
    const update = (cv: Cv, change: (e: Cv["experience"][number]) => Cv["experience"][number]) => ({
      ...cv,
      experience: cv.experience.map((e) => (e.id === entryId ? change(e) : e)),
    })
    if (p.length === 3)
      return {
        kind: "order",
        get: (cv) => entry(cv)?.bullets.map((b) => b.id),
        set: (cv, ids) => update(cv, (e) => ({ ...e, bullets: ids.map((id) => e.bullets.find((b) => b.id === id)!) })),
        label: (cv) => `${where(cv)} › bullet order`,
      }
    if (p.length === 4)
      return {
        kind: "text",
        get: (cv) => entry(cv)?.bullets.find((b) => b.id === bulletId)?.text,
        set: (cv, text) => update(cv, (e) => ({ ...e, bullets: e.bullets.map((b) => (b.id === bulletId ? { ...b, text } : b)) })),
        label: (cv) => `${where(cv)} › bullet ${(entry(cv)?.bullets.findIndex((b) => b.id === bulletId) ?? 0) + 1}`,
      }
  }

  if (p[0] === "education" && p[2] === "details" && p.length === 4) {
    const [, entryId, , detailId] = p
    const entry = (cv: Cv) => cv.education.find((e) => e.id === entryId)
    return {
      kind: "text",
      get: (cv) => entry(cv)?.details.find((d) => d.id === detailId)?.text,
      set: (cv, text) => ({
        ...cv,
        education: cv.education.map((e) => (e.id === entryId ? { ...e, details: e.details.map((d) => (d.id === detailId ? { ...d, text } : d)) } : e)),
      }),
      label: (cv) => `Education › ${title(entry(cv)?.degree ?? "", entry(cv)?.institution ?? "") || "Untitled"} › detail ${(entry(cv)?.details.findIndex((d) => d.id === detailId) ?? 0) + 1}`,
    }
  }

  if (p[0] === "projects" && (p[2] === "description" || p[2] === "bullets")) {
    const [, projectId, field, bulletId] = p
    const project = (cv: Cv) => cv.projects.find((x) => x.id === projectId)
    const update = (cv: Cv, change: (x: Cv["projects"][number]) => Cv["projects"][number]) => ({
      ...cv,
      projects: cv.projects.map((x) => (x.id === projectId ? change(x) : x)),
    })
    const where = (cv: Cv) => `Projects › ${project(cv)?.name.trim() || "Untitled project"}`
    if (field === "description" && p.length === 3)
      return { kind: "text", get: (cv) => project(cv)?.description, set: (cv, description) => update(cv, (x) => ({ ...x, description })), label: (cv) => `${where(cv)} › description` }
    if (field === "bullets" && p.length === 4)
      return {
        kind: "text",
        get: (cv) => project(cv)?.bullets.find((b) => b.id === bulletId)?.text,
        set: (cv, text) => update(cv, (x) => ({ ...x, bullets: x.bullets.map((b) => (b.id === bulletId ? { ...b, text } : b)) })),
        label: (cv) => `${where(cv)} › bullet ${(project(cv)?.bullets.findIndex((b) => b.id === bulletId) ?? 0) + 1}`,
      }
  }

  if (p[0] === "skills" && p[2] === "items" && p.length === 3) {
    const groupId = p[1]
    const group = (cv: Cv) => cv.skills.find((g) => g.id === groupId)
    return {
      kind: "skills",
      get: (cv) => group(cv)?.items.map((s) => s.trim()).filter(Boolean),
      set: (cv, items) => ({ ...cv, skills: cv.skills.map((g) => (g.id === groupId ? { ...g, items } : g)) }),
      label: (cv) => `Skills › ${group(cv)?.name.trim() || "Skills"}`,
    }
  }
  return null
}

/** Applies changes in order. Changes whose target no longer exists are skipped. */
export function applyChanges(cv: Cv, changes: Pick<ReviewedChange, "path" | "after">[]): Cv {
  return changes.reduce((current, change) => {
    const target = resolveTarget(change.path)
    if (!target || target.get(current) === undefined) return current
    if (target.kind === "text") return typeof change.after === "string" ? target.set(current, change.after) : current
    if (target.kind === "order") {
      const ids = target.get(current)!
      const after = change.after
      const sameSet = Array.isArray(after) && after.length === ids.length && after.every((id) => ids.includes(id))
      return sameSet ? target.set(current, after) : current
    }
    return Array.isArray(change.after) ? target.set(current, change.after) : current
  }, cv)
}

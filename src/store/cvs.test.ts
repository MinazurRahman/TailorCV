import { beforeEach, describe, expect, it, vi } from "vitest"
import { emptyCv } from "@/lib/schema/cv"

// In-memory localStorage so the persist middleware runs as it does in the browser.
const memory = new Map<string, string>()
const stubMemoryStorage = () =>
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
  })
stubMemoryStorage()

const { useCvStore, sanitizePersisted, migratePersisted, STORAGE_KEY } = await import("./cvs")
const store = () => useCvStore.getState()

beforeEach(() => {
  stubMemoryStorage()
  memory.clear()
  useCvStore.setState({ cvs: {}, saveFailed: false })
})

describe("cv store", () => {
  it("creates, renames and persists a CV to localStorage", () => {
    const id = store().createCv("Main CV")
    store().renameCv(id, "Design CV")
    expect(store().cvs[id].meta.name).toBe("Design CV")
    expect(JSON.parse(memory.get(STORAGE_KEY)!).state.cvs[id].meta.name).toBe("Design CV")
  })

  it("duplicates into a new CV without touching the original", () => {
    const id = store().createCv("Main CV")
    store().updateCv(id, (cv) => ({ ...cv, summary: "Original" }))
    const copyId = store().duplicateCv(id)!
    store().updateCv(copyId, (cv) => ({ ...cv, summary: "Changed" }))
    expect(copyId).not.toBe(id)
    expect(store().cvs[copyId].meta.name).toBe("Main CV (copy)")
    expect(store().cvs[id].summary).toBe("Original")
  })

  it("updates updatedAt on every change", () => {
    vi.useFakeTimers({ now: new Date("2026-01-01T00:00:00Z") })
    const id = store().createCv()
    vi.setSystemTime(new Date("2026-02-01T00:00:00Z"))
    store().updateCv(id, (cv) => ({ ...cv, summary: "x" }))
    expect(store().cvs[id].meta.updatedAt).toBe("2026-02-01T00:00:00.000Z")
    vi.useRealTimers()
  })

  it("deletes and restores for Undo", () => {
    const id = store().createCv()
    const snapshot = store().cvs[id]
    store().deleteCv(id)
    expect(store().cvs[id]).toBeUndefined()
    store().restoreCv(snapshot)
    expect(store().cvs[id]).toEqual(snapshot)
  })

  it("flags a failed save instead of throwing", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError")
      },
      removeItem: () => {},
    })
    store().createCv()
    expect(store().saveFailed).toBe(true)
  })
})

describe("sanitizePersisted", () => {
  it("keeps valid CVs and sets aside unreadable ones", () => {
    const good = emptyCv("Good", "2026-01-01T00:00:00.000Z")
    const { cvs, unreadable } = sanitizePersisted({ cvs: { [good.meta.id]: good, bad: { meta: { id: "bad" } } } })
    expect(Object.keys(cvs)).toEqual([good.meta.id])
    expect(unreadable).toHaveLength(1)
  })

  it("handles missing or garbage state", () => {
    expect(sanitizePersisted(null)).toEqual({ cvs: {}, unreadable: [] })
    expect(sanitizePersisted({ cvs: "nope" })).toEqual({ cvs: {}, unreadable: [] })
  })
})

describe("migratePersisted", () => {
  it("adds paperSize to version 1 CVs so they pass the current schema", () => {
    const v1 = emptyCv("Old", "2026-01-01T00:00:00.000Z") as { meta: Record<string, unknown> }
    delete v1.meta.paperSize
    const migrated = migratePersisted({ cvs: { [v1.meta.id as string]: v1 } }, 1)
    const { cvs, unreadable } = sanitizePersisted(migrated)
    expect(unreadable).toEqual([])
    expect(Object.values(cvs)[0].meta.paperSize).toBe("a4")
  })
})

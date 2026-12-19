// SECURITY.md 5.6: invisible and zero-width characters can hide instructions from the user while the
// model still reads them. Strip them (and control characters other than newline and tab) from every
// string before anything is sent to a provider.

const HIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­͏؜ᅟᅠ឴឵᠎​-‏‪-‮⁠-⁯ㅤ︀-️﻿ﾠ\u{E0000}-\u{E007F}]/gu

export function stripHidden(text: string): string {
  return text.normalize("NFC").replace(HIDDEN, "")
}

/** Applies stripHidden to every string inside a JSON-like value. */
export function stripHiddenDeep<T>(value: T): T {
  if (typeof value === "string") return stripHidden(value) as T
  if (Array.isArray(value)) return value.map(stripHiddenDeep) as T
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, stripHiddenDeep(v)])) as T
  return value
}

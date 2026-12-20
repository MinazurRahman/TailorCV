// Consent before the first AI action (SECURITY.md 2.4). Stored with a version and the provider, so
// changing either asks again. "Don't show again" remembers it in this browser; otherwise it lasts
// for this browser session only.

export const CONSENT_VERSION = 1
export const CONSENT_KEY = "tailorcv:ai-consent"

const token = (provider: string) => `v${CONSENT_VERSION}:${provider}`

function read(storage: () => Storage) {
  try {
    return storage().getItem(CONSENT_KEY)
  } catch {
    return null
  }
}

export function hasConsent(provider: string): boolean {
  return read(() => localStorage) === token(provider) || read(() => sessionStorage) === token(provider)
}

export function saveConsent(provider: string, remember: boolean) {
  try {
    ;(remember ? localStorage : sessionStorage).setItem(CONSENT_KEY, token(provider))
  } catch {
    // Storage blocked: consent holds for this page only, and the dialog shows again next time.
  }
}

export function clearConsent() {
  for (const storage of [() => localStorage, () => sessionStorage])
    try {
      storage().removeItem(CONSENT_KEY)
    } catch {}
}

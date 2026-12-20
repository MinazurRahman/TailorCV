// Light or dark theme. With no saved choice the device setting decides; the toggle saves a choice in
// this browser. The tokens for each theme live in globals.css under :root and :root[data-theme="dark"].

export type Theme = "light" | "dark"
export const THEME_KEY = "tailorcv:theme"

/**
 * Runs in <head> before the first paint (app/layout.tsx), so a dark page never flashes white.
 * A constant string with the request's CSP nonce; it contains no user data.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=d?"dark":"light"}catch(e){document.documentElement.dataset.theme="light"}})()`

export const currentTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light")

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Storage blocked: the choice still applies until the page reloads.
  }
}

/** Calls back whenever the theme changes: from the toggle, or from the device when nothing is saved. */
export function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  const media = matchMedia("(prefers-color-scheme: dark)")
  const followDevice = () => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem(THEME_KEY)
    } catch {}
    if (!saved) document.documentElement.dataset.theme = media.matches ? "dark" : "light"
  }
  media.addEventListener("change", followDevice)
  return () => {
    observer.disconnect()
    media.removeEventListener("change", followDevice)
  }
}

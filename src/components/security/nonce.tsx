"use client"

import { createContext, useContext } from "react"

// The per-request CSP nonce, for the few scripts we load ourselves (Turnstile).
const NonceContext = createContext<string | undefined>(undefined)

export function NonceProvider({ nonce, children }: { nonce?: string; children: React.ReactNode }) {
  return <NonceContext value={nonce}>{children}</NonceContext>
}

export const useNonce = () => useContext(NonceContext)

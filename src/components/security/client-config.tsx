"use client"

import { createContext, useContext } from "react"
import type { ProviderId } from "@/lib/ai/providers-info"

// Per-request values the server hands to client components: the CSP nonce (for the Turnstile
// script) and which AI provider is configured (for the consent dialog). Neither is secret.
type ClientConfig = { nonce?: string; aiProvider: ProviderId }

const ClientConfigContext = createContext<ClientConfig>({ aiProvider: "mock" })

export function ClientConfigProvider({ children, ...config }: ClientConfig & { children: React.ReactNode }) {
  return <ClientConfigContext value={config}>{children}</ClientConfigContext>
}

export const useNonce = () => useContext(ClientConfigContext).nonce
export const useAiProvider = () => useContext(ClientConfigContext).aiProvider

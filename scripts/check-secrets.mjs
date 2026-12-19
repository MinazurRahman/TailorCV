#!/usr/bin/env node
// Fails if anything that looks like a secret is about to be committed or has reached the client bundle.
//   node scripts/check-secrets.mjs --staged         files staged for commit (pre-commit hook)
//   node scripts/check-secrets.mjs --dir .next/static  build output shipped to browsers
// Prints the file and the kind of secret, never the secret itself.
import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

export const PATTERNS = [
  ["Google API key", /AIza[0-9A-Za-z_-]{35}/],
  ["Google API key", /\bAQ\.[0-9A-Za-z_-]{30,}/],
  ["Groq API key", /\bgsk_[0-9A-Za-z]{20,}/],
  ["OpenRouter API key", /\bsk-or-v1-[0-9a-f]{32,}/],
  ["OpenAI-style key", /\bsk-[0-9A-Za-z]{32,}/],
  ["Private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
]

/** Values of secret-looking variables in local env files, matched literally. */
export function envSecrets(root = process.cwd()) {
  const values = []
  for (const name of [".env", ".env.local", ".env.development.local", ".env.production.local"]) {
    const file = join(root, name)
    if (!existsSync(file)) continue
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]*(KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*)\s*=\s*["']?([^"'\s#]+)/)
      // NEXT_PUBLIC_ values are shipped to browsers on purpose (for example the Turnstile site key).
      if (m && m[3].length >= 12 && !m[1].startsWith("NEXT_PUBLIC_")) values.push([m[1], m[3]])
    }
  }
  return values
}

/** Returns the kinds of secret found in text (empty when clean). */
export function findSecrets(text, literals = []) {
  const found = PATTERNS.filter(([, re]) => re.test(text)).map(([kind]) => kind)
  for (const [name, value] of literals) if (text.includes(value)) found.push(`value of ${name}`)
  return [...new Set(found)]
}

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) yield* walk(path)
    else yield path
  }
}

function main(args) {
  const literals = envSecrets()
  const files = []
  if (args[0] === "--staged") {
    const names = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"], { encoding: "utf8" })
      .split("\0")
      .filter(Boolean)
    for (const name of names) {
      // .env.example holds empty placeholders and is the one env file that is meant to be committed.
      if (/(^|\/)\.env(?!\.example$)/.test(name)) files.push([name, ["env file (never commit these)"]])
      else files.push([name, findSecrets(execFileSync("git", ["show", `:${name}`], { encoding: "latin1", maxBuffer: 64 * 1024 * 1024 }), literals)])
    }
  } else if (args[0] === "--dir" && args[1]) {
    if (!existsSync(args[1])) {
      console.error(`check-secrets: ${args[1]} does not exist. Run the build first.`)
      process.exit(2)
    }
    for (const path of walk(args[1])) files.push([path, findSecrets(readFileSync(path, "latin1"), literals)])
  } else {
    console.error("Usage: check-secrets.mjs --staged | --dir <path>")
    process.exit(2)
  }
  const hits = files.filter(([, kinds]) => kinds.length)
  for (const [file, kinds] of hits) console.error(`Possible secret in ${file}: ${kinds.join(", ")}`)
  if (hits.length) {
    console.error("Remove the secret (keep keys in .env.local or the hosting provider's settings) and try again.")
    process.exit(1)
  }
  console.log(`check-secrets: ${files.length} file(s) clean.`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2))

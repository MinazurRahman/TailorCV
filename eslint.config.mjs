import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // SECURITY.md 4.3: CV and AI text is only ever rendered as text nodes.
      "react/no-danger": "error",
    },
  },
  {
    // SECURITY.md 2.2: server code must not log request bodies, CV or job text. Use the redacting logger.
    files: ["src/app/api/**", "src/lib/ai/**", "src/lib/security/**"],
    rules: { "no-console": "error" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

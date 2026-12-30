import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

// La misma hora en todas partes: la CI va en UTC y las reglas de "la noche" dependen de la hora local.
process.env.TZ = "Europe/Madrid"

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    environment: "jsdom",
    include: ["{app,components,hooks,lib}/**/*.test.{ts,tsx}"],
    setupFiles: ["./test/setup.ts"],
    env: { NEXT_PUBLIC_API_URL: "http://api.test" },
    unstubGlobals: true,
    unstubEnvs: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["lib/**/*.{ts,tsx}"],
      exclude: ["lib/api/types/**", "**/*.test.*"],
      reporter: ["text", "html", "lcov"],
      thresholds: { lines: 70, statements: 70, functions: 70, branches: 70 },
    },
  },
})

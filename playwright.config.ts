import { defineConfig, devices } from "@playwright/test"
import { SHEET_URL, WEB_URL } from "./e2e/support/env"

/** Recorridos contra el backend de verdad en Docker: cómo se lanzan, en e2e/README.md. */
export default defineConfig({
  testDir: "./e2e",
  // Cada recorrido crea su propia cuenta o usa la promotora que deja lista `preparar`: no se pisan.
  workers: 3,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    locale: "es-ES",
    timezoneId: "Europe/Madrid",
    // Sin transiciones a medias, que falsean el contraste que mide axe.
    contextOptions: { reducedMotion: "reduce" },
    screenshot: "only-on-failure",
    trace: "on-first-retry",
    // En local vale el Chrome instalado: PW_CHANNEL=chrome.
    channel: process.env.PW_CHANNEL,
  },
  projects: [
    { name: "preparar", testMatch: /support\/setup\.ts/ },
    { name: "movil", testMatch: /fan\/.*\.spec\.ts/, dependencies: ["preparar"], use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
    { name: "escritorio", testMatch: /(landing|promotora\/.*)\.spec\.ts/, dependencies: ["preparar"], use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: [
    { command: "node e2e/support/sheet.mjs", url: SHEET_URL },
    { command: "node e2e/support/serve.mjs", url: WEB_URL },
  ],
})

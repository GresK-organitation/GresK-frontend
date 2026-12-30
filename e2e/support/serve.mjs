// Arranca lo compilado por `npm run e2e:build` igual que el Dockerfile: el servidor autocontenido y sus estáticos.
import { cpSync, existsSync } from "node:fs"

const root = new URL("../../", import.meta.url)
const app = new URL(".next/standalone/", root)
if (!existsSync(app)) throw new Error("Falta la compilación: npm run e2e:build")

cpSync(new URL(".next/static", root), new URL(".next/static", app), { recursive: true })
cpSync(new URL("public", root), new URL("public", app), { recursive: true })

process.env.PORT = "3100"
process.env.HOSTNAME = "localhost"
// Nunca la hoja de verdad, aunque esté en .env.local.
process.env.LANDING_SURVEY_WEBHOOK_URL = "http://localhost:3101"
process.env.LANDING_SURVEY_WEBHOOK_SECRET = "e2e"

await import(new URL("server.js", app).href)

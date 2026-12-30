// Hace de hoja de cálculo de la encuesta: recibe las filas (POST) y las enseña (GET).
import { createServer } from "node:http"

const rows = []

createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json")
  if (req.method !== "POST") return res.end(JSON.stringify(rows))
  let body = ""
  for await (const chunk of req) body += chunk
  rows.push(JSON.parse(body))
  res.end(JSON.stringify({ ok: true }))
}).listen(3101)

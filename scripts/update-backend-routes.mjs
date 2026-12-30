// Actualiza test/backend-routes.json con las rutas del OpenAPI de un backend en marcha (perfil dev).
//   npm run routes:update                          contra el de los e2e (puerto 18080)
//   npm run routes:update -- http://localhost:8080
import { writeFile } from "node:fs/promises"

const base = process.argv[2] ?? "http://localhost:18080"
const res = await fetch(`${base}/v3/api-docs`)
if (!res.ok) throw new Error(`${base} ha respondido ${res.status}: ¿está en marcha con el perfil dev?`)

const METHODS = ["get", "post", "put", "patch", "delete"]
const { paths } = await res.json()
const routes = Object.entries(paths).flatMap(([path, operations]) =>
  METHODS.filter((method) => operations[method]).map((method) => `${method.toUpperCase()} ${path}`),
)
await writeFile(new URL("../test/backend-routes.json", import.meta.url), `${JSON.stringify(routes.sort(), null, 2)}\n`)
console.log(`${routes.length} rutas`)

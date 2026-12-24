import { reportError } from "@/lib/monitoring/report"

// Lo que se escapa de React. Lo que falla al pintar una pantalla lo mandan las páginas de error.
window.addEventListener("error", (event) => {
  if (event.error) void reportError(event.error, window.location.pathname)
})
window.addEventListener("unhandledrejection", (event) => void reportError(event.reason, window.location.pathname))

"use client"

import { useEffect } from "react"

const OVERLAY = 'div.fixed.inset-0[class*="bg-black/"]'
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
const CLOSE_LABEL = /^(cancelar|cerrar|cancel|close)$/i

/**
 * Accesibilidad común de los modales del panel (cuadros sobre un fondo oscuro `fixed inset-0 bg-black/…`).
 * Al aparecer uno: lo anuncia como diálogo (`role="dialog"`, `aria-modal`, título), mueve el foco dentro,
 * mantiene el Tab dentro, cierra con Esc pulsando su botón "Cerrar" o "Cancelar" y devuelve el foco a quien lo abrió.
 * Los diálogos que ya declaran `role="dialog"` (paleta, ayuda de atajos, selector de vínculos) se gestionan solos.
 * Está centralizado aquí para no repetir la misma lógica en cada modal.
 */
export function ModalA11y() {
  useEffect(() => {
    const stack: { overlay: HTMLElement; opener: HTMLElement | null }[] = []
    let counter = 0

    function enhance(overlay: HTMLElement) {
      if (overlay.dataset.a11y) return
      overlay.dataset.a11y = "1"
      if (overlay.hasAttribute("role") || overlay.querySelector('[role="dialog"]')) return

      const panel = (overlay.firstElementChild as HTMLElement | null) ?? overlay
      panel.setAttribute("role", "dialog")
      panel.setAttribute("aria-modal", "true")
      const heading = panel.querySelector<HTMLElement>("h1,h2,h3")
      if (heading) {
        if (!heading.id) heading.id = `modal-title-${++counter}`
        panel.setAttribute("aria-labelledby", heading.id)
      }
      if (!panel.hasAttribute("tabindex")) panel.setAttribute("tabindex", "-1")

      stack.push({ overlay, opener: document.activeElement as HTMLElement | null })
      requestAnimationFrame(() => {
        if (panel.contains(document.activeElement)) return
        ;(panel.querySelector<HTMLElement>(FOCUSABLE) ?? panel).focus()
      })
    }

    function scan(root: ParentNode) {
      if (root instanceof HTMLElement && root.matches(OVERLAY)) enhance(root)
      root.querySelectorAll<HTMLElement>(OVERLAY).forEach(enhance)
    }

    const observer = new MutationObserver((records) => {
      for (const r of records) r.addedNodes.forEach((n) => { if (n instanceof HTMLElement) scan(n) })
      // Un modal que ya no está en la página: devolver el foco a quien lo abrió.
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].overlay.isConnected) continue
        const { opener } = stack.splice(i, 1)[0]
        if (opener && opener.isConnected) opener.focus()
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
    scan(document.body)

    function onKeyDown(e: KeyboardEvent) {
      const top = stack[stack.length - 1]?.overlay
      if (!top || !top.isConnected) return

      if (e.key === "Escape") {
        const close =
          top.querySelector<HTMLElement>('[aria-label="Cerrar"]') ??
          Array.from(top.querySelectorAll<HTMLElement>("button")).find((b) => CLOSE_LABEL.test(b.textContent?.trim() ?? ""))
        if (close) {
          e.preventDefault()
          close.click()
        }
        return
      }

      if (e.key === "Tab") {
        const items = Array.from(top.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null)
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        const active = document.activeElement as HTMLElement | null
        if (!active || !top.contains(active)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && active === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener("keydown", onKeyDown)

    return () => {
      observer.disconnect()
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [])

  return null
}

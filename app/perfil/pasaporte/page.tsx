import { redirect } from "next/navigation"

// La pestaña vive ahora dentro de /perfil (swipe); se mantiene la ruta como alias.
export default function PerfilRedirect() {
  redirect("/perfil?tab=pasaporte")
}

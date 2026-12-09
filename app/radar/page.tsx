import { redirect } from "next/navigation"

// "Cerca de ti" vive ahora en Mi Noche.
export default function RadarPage() {
  redirect("/my-tickets")
}

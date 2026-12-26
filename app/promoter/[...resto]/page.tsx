import { notFound } from "next/navigation"

/** Direcciones del panel que no existen: el aviso sale dentro del panel, con su menú. */
export default function UnknownPromoterPage() {
  notFound()
}

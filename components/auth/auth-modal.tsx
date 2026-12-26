"use client"

import dynamic from "next/dynamic"
import type { ComponentProps } from "react"

const AuthDialog = dynamic(() => import("./auth-dialog").then((m) => m.AuthDialog))

/** Entrar o registrarse. Está en casi todas las pantallas y casi nunca se abre: su código se descarga al abrirlo. */
export function AuthModal(props: ComponentProps<typeof AuthDialog>) {
  return props.open ? <AuthDialog {...props} /> : null
}

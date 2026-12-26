"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { resetSessionExpiredNotice } from "@/lib/api/client"
import { currentToken, endSession, onSessionChange, startSession } from "@/lib/api/session"
import { authService } from "@/lib/auth-service"

export type UserRole = "user" | "promoter" | "admin"

interface AuthContextType {
  /** false mientras se recupera la sesión al cargar: aún no se sabe si la hay. */
  isReady: boolean
  isLoggedIn: boolean
  role: UserRole
  accountId: string | null
  /** Con el access token que devuelve el inicio de sesión. */
  login: (token: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType>({
  isReady: false,
  isLoggedIn: false,
  role: "user",
  accountId: null,
  login: () => {},
  logout: () => {},
})

/** Donde guardaba la sesión la versión anterior: se borra para que no queden tokens en el navegador. */
const LEGACY_KEYS = ["gresk_auth", "gresk_role", "gresk_account_id", "gresk_token"]

// La sesión se pide al cargar el código, sin esperar a que React pinte: casi todo lo demás depende de ella.
if (typeof window !== "undefined") void currentToken()

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key))
    const unsubscribe = onSessionChange(setToken)
    // Se une a la petición de arriba, o usa su respuesta si ya llegó.
    currentToken().then(setToken).finally(() => setIsReady(true))
    return unsubscribe
  }, [])

  const login = useCallback((accessToken: string) => {
    resetSessionExpiredNotice()
    startSession(accessToken)
  }, [])

  const logout = useCallback(() => void endSession(), [])

  // Al renovarse cambia el token pero no la cuenta: quien usa el contexto no se entera.
  const accountId = token ? authService.getAccountIdFromToken(token) : null
  const role = token ? authService.getRoleFromToken(token) : "user"
  const value = useMemo(
    () => ({ isReady, isLoggedIn: accountId !== null, role, accountId, login, logout }),
    [isReady, role, accountId, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

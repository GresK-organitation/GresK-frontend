# GresK — Sesión y roles

El backend decide quién entra y qué puede hacer cada rol ([`security.md`](https://github.com/GresK-organitation/GresK-backend/blob/dev/docs/security.md)). El frontend solo
guarda la sesión, la renueva y adapta lo que enseña.

## Dónde vive cada cosa

| Qué | Dónde | Cuánto dura |
|---|---|---|
| Access token (JWT) | Memoria: `lib/api/session.ts` | 15 min |
| Refresh token | Cookie `gresk_refresh`, HttpOnly: este código no puede leerla | 30 días sin usarse |

En `localStorage` no se guarda nada de la sesión. `AuthProvider` borra las claves que dejaba la versión anterior.

## Cómo funciona

```mermaid
sequenceDiagram
    participant P as Pantalla
    participant S as session.ts
    participant A as API
    Note over P,A: Al cargar la página
    S->>A: POST /auth/refresh con la cookie
    A-->>S: access token y cookie nueva
    Note over P,A: Cada petición
    P->>S: authedFetch
    S->>A: petición con Bearer
    alt 401
        S->>A: POST /auth/refresh
        S->>A: la misma petición, una vez más
    end
    A-->>P: respuesta
```

1. **Entrar**: `loginUser` recibe el access token en el cuerpo y la cookie aparte; `login(token)` lo guarda en memoria.
2. **Cargar la página**: `AuthProvider` llama a `POST /auth/refresh`. Mientras no contesta, `isReady` es `false`: no
   enseñes «Iniciar sesión» hasta que sea `true`.
3. **Pedir datos**: `authedFetch` espera a que se recupere la sesión, renueva el token si está a punto de caducar y,
   ante un 401, lo renueva y reintenta una vez.
4. **Se acaba la sesión**: `authedFetch` lanza `SESSION_EXPIRED_EVENT`; el panel avisa y vuelve a la portada.
5. **Salir**: `logout()` borra el token al momento y llama a `POST /auth/logout`, que cierra la sesión en el backend.

Cada refresh token vale una sola vez y repetirlo cierra la sesión, así que las pestañas se turnan con
`navigator.locks`. Al entrar o salir en una, las demás se enteran por `BroadcastChannel`.

## Uso

```tsx
const { isReady, isLoggedIn, role, accountId, login, logout } = useAuth()
```

- Peticiones con sesión: `request`, que devuelve el JSON y lanza `ApiError`, o `authedFetch` si hace falta la respuesta entera (`lib/api/client.ts`). No leas ni
  guardes el token en otro sitio.
- Tras entrar, el fan va a `/feed`, la promotora a `/promoter` y el administrador a `/admin/dashboard`.
- `role` es `user`, `promoter` o `admin` y sale del access token. Sirve para elegir qué enseñar, no para proteger nada.

## Rutas

No hay protección de rutas en el servidor de Next: la cookie es del dominio de la API y solo viaja a `/api/v1/auth`,
así que el servidor de Next no la recibe. Quien abra una pantalla sin permiso la verá vacía, porque los datos los
niega el backend.

## Contraseñas

Mínimo `MIN_PASSWORD_LENGTH` (`lib/api/account.ts`). El backend rechaza además las más comunes, con un mensaje que se
enseña tal cual.

## Dominios

La cookie es `SameSite=Lax`: la página y la API tienen que estar en el mismo sitio (`gresk.es` y `api.gresk.es`, o
`localhost` con cualquier puerto). En dominios distintos se puede entrar, pero la sesión se pierde al recargar.

/**
 * Iconos de la barra inferior: trazo recto y esquinas vivas, como el resto del lenguaje editorial.
 * Activo = relleno, para que la pestaña no dependa solo del color.
 */
export interface TabIconProps {
  active: boolean
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="butt"
      strokeLinejoin="miter"
    >
      {children}
    </svg>
  )
}

const fill = (active: boolean) => (active ? "currentColor" : "none")

/** Casa con puerta. */
export function HomeIcon({ active }: TabIconProps) {
  return (
    <Icon>
      <path fill={fill(active)} fillRule="evenodd" d={active ? "M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z" : "M3 10.5 12 3l9 7.5V21H3z"} />
      {!active && <path d="M9.5 21v-7h5v7" />}
    </Icon>
  )
}

/** Brújula: la aguja es un rombo. */
export function ExploreIcon({ active }: TabIconProps) {
  return (
    <Icon>
      <path fill={fill(active)} fillRule="evenodd" d={active ? "M3 3h18v18H3zM17 7l-7 3-3 7 7-3z" : "M3 3h18v18H3z"} />
      {!active && <path strokeWidth={1.75} d="m17 7-7 3-3 7 7-3z" />}
    </Icon>
  )
}

/** Luna. */
export function NightIcon({ active }: TabIconProps) {
  return (
    <Icon>
      <path fill={fill(active)} d="M11 3a9.2 9.2 0 1 0 10 11.5A8 8 0 0 1 11 3z" />
    </Icon>
  )
}

/** Busto. */
export function ProfileIcon({ active }: TabIconProps) {
  return (
    <Icon>
      <path fill={fill(active)} d="M8 3h8v8H8zM3 21v-3.5L7 15h10l4 2.5V21z" />
    </Icon>
  )
}

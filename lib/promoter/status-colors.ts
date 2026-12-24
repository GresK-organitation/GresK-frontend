export type SemanticStatus = "success" | "warning" | "error" | "info" | "neutral"

interface StatusClasses {
  /** Pill/badge: background + text + border */
  badge: string
  /** Bare text color, for standalone numbers/labels */
  text: string
  /** Soft background only, for tinted containers */
  soft: string
  /** Border color only (pair with a `border` width class) */
  border: string
  /** Hex value, for inline styles / chart strokes */
  hex: string
}

export const STATUS_CLASSES: Record<SemanticStatus, StatusClasses> = {
  success: {
    badge: "border border-green-200 bg-green-50 text-green-700",
    text: "text-green-600",
    soft: "bg-green-50",
    border: "border-green-200",
    hex: "#16a34a",
  },
  warning: {
    badge: "border border-amber-200 bg-amber-50 text-amber-700",
    text: "text-amber-600",
    soft: "bg-amber-50",
    border: "border-amber-200",
    hex: "#d97706",
  },
  error: {
    badge: "border border-red-200 bg-red-50 text-red-700",
    text: "text-red-600",
    soft: "bg-red-50",
    border: "border-red-200",
    hex: "#dc2626",
  },
  info: {
    badge: "border border-blue-200 bg-blue-50 text-blue-700",
    text: "text-blue-600",
    soft: "bg-blue-50",
    border: "border-blue-200",
    hex: "#2563eb",
  },
  neutral: {
    badge: "border border-gray-200 bg-gray-100 text-gray-700",
    text: "text-gray-500",
    soft: "bg-gray-50",
    border: "border-gray-200",
    hex: "#6b7280",
  },
}

export function statusClasses(status: SemanticStatus): StatusClasses {
  return STATUS_CLASSES[status]
}

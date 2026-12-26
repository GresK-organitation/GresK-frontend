/** Un campo que no ha pasado la validación del backend. */
export interface FieldProblem {
  field: string
  message: string
}

/** Cuerpo de los errores del backend: ProblemDetail (RFC 9457) con los campos extra de GresK. */
export interface ProblemDetail {
  detail?: string
  /** Código estable del error (`TICKETS_SOLD_OUT`…). */
  code?: string
  errors?: FieldProblem[]
  /** Identificador de la petición en los logs del backend. */
  traceId?: string
}

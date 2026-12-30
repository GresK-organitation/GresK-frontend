/** Lo único que se usa del SDK. En un módulo aparte para que el compilador deje fuera lo demás. */
export { captureException, dedupeIntegration, flush, init, linkedErrorsIntegration } from "@sentry/nextjs"

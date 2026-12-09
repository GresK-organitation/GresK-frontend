import { NextResponse } from "next/server"

export async function GET() {
  // In mock mode, return a fake OAuth URL that redirects back with a success state.
  // A real implementation would redirect to Google's OAuth consent screen.
  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/promoter/emails/settings?connected=true`
  return NextResponse.json({ authorizationUrl: callbackUrl })
}

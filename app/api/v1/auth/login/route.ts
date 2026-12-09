import { NextResponse } from "next/server"

// sub: "mock-promoter-id" | roles: ["ROLE_PROMOTER"]
const PROMOTER_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" +
  ".eyJzdWIiOiJtb2NrLXByb21vdGVyLWlkIiwicm9sZXMiOlsiUk9MRV9QUk9NT1RFUiJdLCJleHAiOjk5OTk5OTk5OTl9" +
  ".mock-sig"

// sub: "mock-user-id" | roles: ["ROLE_USER"]  → usuario Javier C.
const USER1_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" +
  ".eyJzdWIiOiJtb2NrLXVzZXItaWQiLCJyb2xlcyI6WyJST0xFX1VTRVIiXSwiZXhwIjo5OTk5OTk5OTk5fQ" +
  ".mock-sig"

// sub: "mock-user-2-id" | roles: ["ROLE_USER"]  → usuario Ana R.
// payload: {"sub":"mock-user-2-id","roles":["ROLE_USER"],"exp":9999999999}
const USER2_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" +
  ".eyJzdWIiOiJtb2NrLXVzZXItMi1pZCIsInJvbGVzIjpbIlJPTEVfVVNFUiJdLCJleHAiOjk5OTk5OTk5OTl9" +
  ".mock-sig"

// sub: "mock-admin-id" | roles: ["ROLE_ADMIN"]
const ADMIN_TOKEN =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9" +
  ".eyJzdWIiOiJtb2NrLWFkbWluLWlkIiwicm9sZXMiOlsiUk9MRV9BRE1JTiJdLCJleHAiOjk5OTk5OTk5OTl9" +
  ".mock-sig"

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({})) as { email?: string }
  const email = body.email ?? ""
  const isAdmin    = email.includes("admin")
  const isPromoter = email.includes("promoter") || email.includes("promotora")
  const isUser2    = email.includes("2") || email.includes("ana") || email.includes("user2")
  const token = isAdmin ? ADMIN_TOKEN : isPromoter ? PROMOTER_TOKEN : isUser2 ? USER2_TOKEN : USER1_TOKEN
  return NextResponse.json({ token, expiresIn: 86400 }, { status: 200 })
}

import assert from "node:assert/strict"
import { test } from "node:test"
import { totalPages } from "./page.ts"

test("número de páginas a partir del total", () => {
  assert.equal(totalPages({ total: 0, size: 20 }), 1)
  assert.equal(totalPages({ total: 20, size: 20 }), 1)
  assert.equal(totalPages({ total: 21, size: 20 }), 2)
  assert.equal(totalPages({ total: 3, size: 0 }), 3)
})

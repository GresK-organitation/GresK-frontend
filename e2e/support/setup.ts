import { test } from "@playwright/test"
import { ensurePromoter } from "./api"

test("hay una promotora aprobada", ({ request }) => ensurePromoter(request))

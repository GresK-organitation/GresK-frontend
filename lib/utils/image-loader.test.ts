import { expect, test } from "vitest"
import imageLoader from "./image-loader"

const BASE = "https://res.cloudinary.com/demo/image/upload/"

test("añade el ancho detrás de las transformaciones que ya trae la dirección", () => {
  expect(imageLoader({ src: `${BASE}ar_1:1,c_crop,g_auto:face,w_300/r_max/co_rgb:68D2E7,e_outline:outer:15/users/ana.png`, width: 96 })).toBe(`${BASE}ar_1:1,c_crop,g_auto:face,w_300/r_max/co_rgb:68D2E7,e_outline:outer:15/c_limit,w_96,q_auto,f_auto/users/ana.png`)
})

test("una foto sin transformaciones conserva su versión y su carpeta", () => {
  expect(imageLoader({ src: `${BASE}v1700/events/covers/x_1.jpg`, width: 640 })).toBe(`${BASE}c_limit,w_640,q_auto,f_auto/v1700/events/covers/x_1.jpg`)
})

test("las firmadas y las de otros orígenes piden siempre el original", () => {
  for (const src of [`${BASE}s--abc--/users/ana.png`, "https://i.scdn.co/image/ab67"]) {
    expect(imageLoader({ src, width: 640 }).split("#")[0]).toBe(src)
  }
})

test("las capturas de la landing tienen cada ancho en su archivo", () => {
  const widths = [96, 640, 1080, 1920, 3840].map((width) => imageLoader({ src: "/landing/emails.webp", width }))
  expect(widths).toEqual(["640", "640", "1080", "1920", "1920"].map((w) => `/landing/emails-${w}.webp`))
})

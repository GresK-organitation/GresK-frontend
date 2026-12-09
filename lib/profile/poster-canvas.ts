import type { Poster, PosterArtist } from "./poster.ts"

/**
 * Dibuja el cartel en un <canvas> 1080×1350 (PNG para compartir). Sin dependencias: se usa Canvas 2D
 * y las fuentes ya cargadas por la página. El resto del archivo es lógica de maquetación pura.
 */

export const POSTER_W = 1080
export const POSTER_H = 1350

const INK = "#000000"
const PAPER = "#ffffff"
const ACCENT = "#FF3B00"
const MARGIN = 64
const BORDER = 10

export interface PosterFonts {
  sans: string
  mono: string
}

export interface PosterMeta {
  name: string
  tier: string
  year: number
  eventsCount: number
  /** 0 = sin valoraciones. */
  avgRating: number
  points: number
  nextTierPoints: number
  /** Foto ya cargada con CORS; null → iniciales. */
  avatar: HTMLImageElement | null
}

/** "Claude Verify" → "CV". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase()
}

/** Carga la foto con CORS anónimo para no manchar el canvas; null si falla (se usan iniciales). */
export function loadAvatar(url: string | undefined | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null)
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

type Measure = (text: string, size: number) => number

/** Mayor tamaño (≤ `start`, ≥ `min`) con el que `text` cabe en `maxWidth`. */
export function fitFontSize(measure: Measure, text: string, maxWidth: number, start: number, min: number): number {
  let size = start
  while (size > min && measure(text, size) > maxWidth) size -= 2
  return Math.max(size, min)
}

/** Reparte palabras en líneas que no superen `maxWidth`. */
export function wrapWords(measure: Measure, words: string[], maxWidth: number, size: number): string[][] {
  const lines: string[][] = []
  let current: string[] = []
  for (const w of words) {
    const next = [...current, w]
    if (current.length > 0 && measure(next.join(" "), size) > maxWidth) {
      lines.push(current)
      current = [w]
    } else {
      current = next
    }
  }
  if (current.length > 0) lines.push(current)
  return lines
}

/** Lee las familias tipográficas reales (next/font las renombra) para pasarlas al canvas. */
export function resolveFonts(): PosterFonts {
  const probe = (cls: string) => {
    const el = document.createElement("span")
    el.className = cls
    el.style.position = "absolute"
    el.style.visibility = "hidden"
    document.body.appendChild(el)
    const family = getComputedStyle(el).fontFamily
    el.remove()
    return family
  }
  return { sans: probe("font-sans") || "sans-serif", mono: probe("font-mono") || "monospace" }
}

function setFont(ctx: CanvasRenderingContext2D, family: string, size: number, weight: number) {
  ctx.font = `${weight} ${size}px ${family}`
}

/** Dibuja con un factor de escala `s`; devuelve la `y` final. Con `dry` solo mide. */
function layout(
  ctx: CanvasRenderingContext2D,
  poster: Poster,
  meta: PosterMeta,
  fonts: PosterFonts,
  s: number,
  dry: boolean,
): number {
  const innerW = POSTER_W - MARGIN * 2
  const measureSans: Measure = (t, size) => (setFont(ctx, fonts.sans, size, 900), ctx.measureText(t).width)
  const measureMono: Measure = (t, size) => (setFont(ctx, fonts.mono, size, 700), ctx.measureText(t).width)
  ctx.textBaseline = "alphabetic"
  ctx.textAlign = "left"
  const rule = (y: number) => {
    if (dry) return
    ctx.fillStyle = INK
    ctx.fillRect(BORDER, y, POSTER_W - BORDER * 2, 4)
  }

  // Cinta superior
  let y = BORDER
  if (!dry) {
    ctx.fillStyle = INK
    ctx.fillRect(BORDER, y, POSTER_W - BORDER * 2, 76)
    setFont(ctx, fonts.mono, 26, 700)
    ctx.fillStyle = PAPER
    ctx.fillText(`// CARTEL · ${meta.year}`, MARGIN, y + 49)
    const tag = `[ ${meta.tier} ]`
    const tw = ctx.measureText(tag).width + 28
    ctx.fillStyle = ACCENT
    ctx.fillRect(POSTER_W - MARGIN - tw, y + 16, tw, 44)
    ctx.fillStyle = INK
    ctx.fillText(tag, POSTER_W - MARGIN - tw + 14, y + 49)
  }
  y += 76

  // Cabecera: foto + nombre (a lo sumo 2 líneas)
  const pad = 32 * s
  const av = 150 * s
  y += pad
  const nameX = MARGIN + av + 36
  const nameW = POSTER_W - MARGIN - nameX
  const nameWords = meta.name.toUpperCase().split(/\s+/).filter(Boolean)
  let nameSize = 84 * s
  let nameLines = wrapWords(measureSans, nameWords, nameW, nameSize)
  while ((nameLines.length > 2 || nameWords.some((w) => measureSans(w, nameSize) > nameW)) && nameSize > 34) {
    nameSize -= 4
    nameLines = wrapWords(measureSans, nameWords, nameW, nameSize)
  }
  nameLines = nameLines.slice(0, 2)
  if (!dry) {
    ctx.fillStyle = INK
    ctx.fillRect(MARGIN, y, av, av)
    if (meta.avatar) drawGrayCover(ctx, meta.avatar, MARGIN + 4, y + 4, av - 8)
    else {
      ctx.fillStyle = PAPER
      ctx.fillRect(MARGIN + 4, y + 4, av - 8, av - 8)
      ctx.fillStyle = INK
      setFont(ctx, fonts.sans, av * 0.42, 900)
      ctx.textAlign = "center"
      ctx.fillText(initials(meta.name), MARGIN + av / 2, y + av * 0.64)
      ctx.textAlign = "left"
    }
    const blockH = nameLines.length * nameSize * 0.95
    let ny = y + (av - blockH) / 2 + nameSize * 0.82
    setFont(ctx, fonts.sans, nameSize, 900)
    ctx.fillStyle = INK
    for (const line of nameLines) {
      ctx.fillText(line.join(" "), nameX, ny)
      ny += nameSize * 0.95
    }
  }
  y += av + pad
  rule(y)
  y += 4

  // Franja de datos: eventos / media / puntos
  const cells: [string, string][] = [
    [String(meta.eventsCount), "EVENTOS"],
    [meta.avgRating > 0 ? `${meta.avgRating.toFixed(1)}★` : "—", "MEDIA"],
    [String(meta.points), "PUNTOS"],
  ]
  const cw = innerW / cells.length
  const stripH = 118 * s
  if (!dry) {
    cells.forEach(([v, label], i) => {
      const cx = MARGIN + cw * i + cw / 2
      ctx.textAlign = "center"
      setFont(ctx, fonts.mono, 56 * s, 900)
      ctx.fillStyle = INK
      ctx.fillText(v, cx, y + 70 * s, cw - 16)
      setFont(ctx, fonts.mono, 18 * s, 700)
      ctx.fillStyle = "rgba(0,0,0,0.5)"
      ctx.fillText(label, cx, y + 100 * s)
      ctx.textAlign = "left"
      if (i > 0) {
        ctx.fillStyle = INK
        ctx.fillRect(MARGIN + cw * i - 1, y + 22 * s, 3, stripH - 44 * s)
      }
    })
  }
  y += stripH
  rule(y)
  y += 4

  // Progreso de nivel
  const barH = 26 * s
  y += 22 * s
  if (!dry) {
    setFont(ctx, fonts.mono, 20 * s, 700)
    ctx.fillStyle = "rgba(0,0,0,0.5)"
    ctx.fillText("PROGRESO", MARGIN, y + 20 * s)
    ctx.textAlign = "right"
    ctx.fillStyle = INK
    ctx.fillText(`${meta.points} / ${meta.nextTierPoints} PTS`, POSTER_W - MARGIN, y + 20 * s)
    ctx.textAlign = "left"
    const by = y + 34 * s
    ctx.fillStyle = INK
    ctx.fillRect(MARGIN, by, innerW, barH)
    ctx.fillStyle = PAPER
    ctx.fillRect(MARGIN + 4, by + 4, innerW - 8, barH - 8)
    const pct = meta.nextTierPoints > 0 ? Math.min(meta.points / meta.nextTierPoints, 1) : 0
    ctx.fillStyle = ACCENT
    ctx.fillRect(MARGIN + 4, by + 4, (innerW - 8) * pct, barH - 8)
  }
  y += 34 * s + barH + 22 * s
  rule(y)
  y += 4

  // Etiqueta de los artistas
  if (poster.headliners.length > 0) {
    y += 26 * s
    if (!dry) {
      setFont(ctx, fonts.mono, 22 * s, 700)
      ctx.fillStyle = ACCENT
      ctx.fillText("// MÁS VISTOS", MARGIN, y)
    }
  }

  // Cabezas de cartel
  const sizes = [172, 136, 106]
  y += 24 * s
  poster.headliners.forEach((a, i) => {
    const label = a.name.toUpperCase()
    const size = fitFontSize(measureSans, label, innerW, sizes[i] * s, 44)
    y += size * 0.9
    if (!dry) {
      setFont(ctx, fonts.sans, size, 900)
      ctx.fillStyle = INK
      ctx.fillText(label, MARGIN, y)
      const w = ctx.measureText(label).width
      const mark = markOf(a)
      if (mark) {
        setFont(ctx, fonts.mono, Math.max(22, size * 0.22), 700)
        ctx.fillStyle = a.early ? ACCENT : "rgba(0,0,0,0.55)"
        ctx.fillText(mark, Math.min(MARGIN + w + 14, POSTER_W - MARGIN - 160), y - size * 0.55)
      }
    }
    y += 14 * s
  })
  y += 22 * s
  rule(y)
  y += 4

  // Segunda línea: palabras con separadores naranjas
  const supportSize = 50 * s
  const supportText = poster.support.map((a) => a.name.toUpperCase())
  if (supportText.length > 0) {
    y += 24 * s
    const lines = wrapWords(measureSans, supportText.map((t, i) => (i > 0 ? `· ${t}` : t)), innerW, supportSize)
    for (const line of lines) {
      y += supportSize * 1.12
      if (!dry) {
        let x = MARGIN
        for (const part of line) {
          const lead = part.startsWith("· ")
          const dot = lead && x > MARGIN // al principio de una línea envuelta no va separador
          setFont(ctx, fonts.sans, supportSize, 900)
          if (dot) {
            ctx.fillStyle = ACCENT
            ctx.fillText("·", x, y)
            x += ctx.measureText("· ").width
          }
          ctx.fillStyle = INK
          const text = lead ? part.slice(2) : part
          ctx.fillText(text, x, y)
          x += ctx.measureText(text + "  ").width
        }
      }
    }
    y += 24 * s
    rule(y)
    y += 4
  }

  // Letra pequeña
  if (poster.small.length > 0) {
    const smallSize = 24 * s
    y += 20 * s
    const names = poster.small.map((a: PosterArtist) => a.name.toUpperCase())
    const lines = wrapWords(measureMono, names.map((n, i) => (i > 0 ? `/ ${n}` : n)), innerW, smallSize)
    for (const line of lines) {
      y += smallSize * 1.5
      if (!dry) {
        setFont(ctx, fonts.mono, smallSize, 700)
        ctx.fillStyle = "rgba(0,0,0,0.7)"
        ctx.fillText(line.join(" "), MARGIN, y)
      }
    }
    y += 20 * s
    rule(y)
    y += 4
  }

  // Géneros
  if (poster.genres.length > 0) {
    if (!dry) {
      ctx.fillStyle = INK
      ctx.fillRect(BORDER, y, POSTER_W - BORDER * 2, 72 * s)
      setFont(ctx, fonts.mono, 24 * s, 700)
      ctx.fillStyle = PAPER
      ctx.fillText(poster.genres.join("  /  ").toUpperCase(), MARGIN, y + 45 * s, innerW)
    }
    y += 72 * s
  }

  return y
}

/** Pinta el cartel completo, reduciendo la escala hasta que todo cabe en el lienzo. */
export function drawPoster(canvas: HTMLCanvasElement, poster: Poster, meta: PosterMeta, fonts: PosterFonts): void {
  canvas.width = POSTER_W
  canvas.height = POSTER_H
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas no disponible")

  const footer = 84
  let s = 1
  while (s > 0.5 && layout(ctx, poster, meta, fonts, s, true) > POSTER_H - BORDER - footer) s -= 0.05

  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, POSTER_W, POSTER_H)
  layout(ctx, poster, meta, fonts, s, false)

  // Marca
  ctx.fillStyle = INK
  ctx.fillRect(BORDER, POSTER_H - BORDER - footer + 8, POSTER_W - BORDER * 2, footer - 8)
  ctx.textBaseline = "alphabetic"
  setFont(ctx, fonts.sans, 44, 900)
  ctx.fillStyle = PAPER
  ctx.fillText("GresK", MARGIN, POSTER_H - BORDER - 22)
  setFont(ctx, fonts.mono, 22, 700)
  ctx.fillStyle = ACCENT
  ctx.textAlign = "right"
  ctx.fillText("TU CARTEL, TUS NOCHES", POSTER_W - MARGIN, POSTER_H - BORDER - 26)
  ctx.textAlign = "left"

  // Marco
  ctx.strokeStyle = INK
  ctx.lineWidth = BORDER * 2
  ctx.strokeRect(0, 0, POSTER_W, POSTER_H)
}

/** Dibuja `img` recortada en cuadrado, en escala de grises (el filtro de canvas no existe en Safari antiguo). */
function drawGrayCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, size: number) {
  const side = Math.min(img.naturalWidth, img.naturalHeight)
  if (side === 0) return
  const tmp = document.createElement("canvas")
  tmp.width = tmp.height = Math.round(size)
  const t = tmp.getContext("2d")
  if (!t) return
  t.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, tmp.width, tmp.height)
  const data = t.getImageData(0, 0, tmp.width, tmp.height)
  for (let i = 0; i < data.data.length; i += 4) {
    const g = data.data[i] * 0.3 + data.data[i + 1] * 0.59 + data.data[i + 2] * 0.11
    data.data[i] = data.data[i + 1] = data.data[i + 2] = g
  }
  t.putImageData(data, 0, 0)
  ctx.drawImage(tmp, x, y)
}

function markOf(a: PosterArtist): string {
  const parts: string[] = []
  if (a.count > 1) parts.push(`×${a.count}`)
  if (a.early) parts.push("LO VISTE ANTES")
  else if (a.discovered) parts.push("✱")
  return parts.join(" ")
}

/** Canvas → PNG. */
export function posterToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo generar la imagen"))), "image/png"),
  )
}

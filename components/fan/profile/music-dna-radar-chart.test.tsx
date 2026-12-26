import { render, screen } from "@testing-library/react"
import { expect, test } from "vitest"
import { DIMENSION_ORDER } from "@/lib/api/musicdna"
import { MusicDnaRadarChart } from "./music-dna-radar-chart"

/** Lo que ocupa cada letra de Geist Mono a 11 px. */
const CHAR_WIDTH = 6.6

test("los nombres de las seis dimensiones caben enteros en el dibujo", () => {
  render(<MusicDnaRadarChart primary={DIMENSION_ORDER.map(({ key, axisLabel }) => ({ key, label: axisLabel, score: 5 }))} />)
  const svg = screen.getByRole("img", { name: "Radar de ADN musical" })
  const [, , width, height] = svg.getAttribute("viewBox")!.split(" ").map(Number)

  const lines = [...svg.querySelectorAll("tspan")]
  expect(lines.map((l) => l.textContent).join(" ")).toBe(DIMENSION_ORDER.map((d) => d.axisLabel).join(" "))

  for (const line of lines) {
    const long = line.textContent!.length * CHAR_WIDTH
    const x = Number(line.getAttribute("x"))
    const left = { start: x, middle: x - long / 2, end: x - long }[line.parentElement!.getAttribute("text-anchor")!]!
    expect(left, line.textContent!).toBeGreaterThanOrEqual(0)
    expect(left + long, line.textContent!).toBeLessThanOrEqual(width)
    expect(Number(line.getAttribute("y"))).toBeGreaterThan(6)
    expect(Number(line.getAttribute("y"))).toBeLessThan(height - 6)
  }
})

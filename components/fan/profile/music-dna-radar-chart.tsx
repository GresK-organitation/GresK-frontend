"use client"

import { useEffect, useMemo, useState } from "react"

export interface DimensionPoint {
  key: string
  label: string
  score: number // 0-10
}

interface MusicDnaRadarChartProps {
  primary: DimensionPoint[]
  secondary?: DimensionPoint[]
  secondaryName?: string
  size?: number
  onDimensionPress?: (key: string) => void
}

const GRID_LEVELS = [2, 4, 6, 8, 10]
const LABEL_OFFSET = 26

function polarPoint(angle: number, radius: number, center: number): readonly [number, number] {
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)] as const
}

export function MusicDnaRadarChart({
  primary,
  secondary,
  secondaryName,
  size = 320,
  onDimensionPress,
}: MusicDnaRadarChartProps) {
  const [grown, setGrown] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setGrown(true), 120)
    return () => clearTimeout(t)
  }, [])

  const center = size / 2
  const maxRadius = size / 2 - 48
  const count = primary.length

  const angleFor = useMemo(() => (i: number) => (Math.PI * 2 * i) / count - Math.PI / 2, [count])

  const gridPolygons = useMemo(
    () =>
      GRID_LEVELS.map((level) =>
        primary.map((_, i) => polarPoint(angleFor(i), (level / 10) * maxRadius, center).join(",")).join(" ")
      ),
    [primary, angleFor, maxRadius, center]
  )

  const axisLines = useMemo(
    () => primary.map((_, i) => polarPoint(angleFor(i), maxRadius, center)),
    [primary, angleFor, maxRadius, center]
  )

  const primaryPoints = useMemo(
    () => primary.map((d, i) => polarPoint(angleFor(i), (d.score / 10) * maxRadius, center).join(",")).join(" "),
    [primary, angleFor, maxRadius, center]
  )

  const secondaryPoints = useMemo(
    () =>
      secondary
        ? secondary.map((d, i) => polarPoint(angleFor(i), (d.score / 10) * maxRadius, center).join(",")).join(" ")
        : "",
    [secondary, angleFor, maxRadius, center]
  )

  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Radar de ADN musical" className="w-full max-w-sm">
        {gridPolygons.map((points, idx) => (
          <polygon key={idx} points={points} fill="none" stroke="#00000033" strokeWidth={1} />
        ))}
        {axisLines.map(([x, y], i) => (
          <line key={i} x1={center} y1={center} x2={x} y2={y} stroke="#00000033" strokeWidth={1} />
        ))}

        <g
          style={{
            transformOrigin: `${center}px ${center}px`,
            transform: grown ? "scale(1)" : "scale(0)",
            transition: "transform 700ms ease-out",
          }}
        >
          {secondary && (
            <polygon
              points={secondaryPoints}
              fill="#000000"
              fillOpacity={0.12}
              stroke="#000000"
              strokeWidth={2}
              strokeDasharray="5 4"
            />
          )}
          <polygon points={primaryPoints} fill="#FF3B00" fillOpacity={0.25} stroke="#FF3B00" strokeWidth={2} />
        </g>

        {primary.map((d, i) => {
          const angle = angleFor(i)
          const [x, y] = polarPoint(angle, (d.score / 10) * maxRadius, center)
          const [lx, ly] = polarPoint(angle, maxRadius + LABEL_OFFSET, center)
          const cos = Math.cos(angle)
          const anchor = Math.abs(cos) < 0.3 ? "middle" : cos > 0 ? "start" : "end"

          return (
            <g key={d.key}>
              <text
                x={lx}
                y={ly}
                textAnchor={anchor}
                dominantBaseline="middle"
                className="fill-black font-mono text-[10px] font-bold uppercase tracking-wide"
              >
                {d.label}
              </text>
              <g
                role={onDimensionPress ? "button" : undefined}
                tabIndex={onDimensionPress ? 0 : undefined}
                aria-label={`${d.label}: ${d.score.toFixed(1)} de 10`}
                onClick={() => onDimensionPress?.(d.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onDimensionPress?.(d.key)
                }}
                className={onDimensionPress ? "cursor-pointer outline-none" : undefined}
              >
                <circle cx={x} cy={y} r={22} fill="transparent" />
                <circle cx={x} cy={y} r={4} fill="#000000" />
              </g>
            </g>
          )
        })}
      </svg>

      {secondary && secondaryName && (
        <div className="mt-3 flex items-center gap-4 font-mono text-[11px] font-bold uppercase tracking-widest text-black/60">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 bg-[#FF3B00]" /> Tú
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 border border-black bg-white" /> {secondaryName}
          </span>
        </div>
      )}
    </div>
  )
}

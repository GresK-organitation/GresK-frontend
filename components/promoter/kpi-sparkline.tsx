"use client"

import { Line, LineChart, ResponsiveContainer } from "recharts"

interface KpiSparklineProps {
  data: number[]
  color?: string
  heightClass?: string
}

export function KpiSparkline({ data, color = "#2563eb", heightClass = "h-10" }: KpiSparklineProps) {
  if (data.length < 2) return null

  const points = data.map((value, i) => ({ i, value }))

  return (
    <div className={`${heightClass} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

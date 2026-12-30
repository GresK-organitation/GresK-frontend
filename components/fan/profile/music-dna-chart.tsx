"use client"

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

/** Puntuación media del ADN musical a lo largo del tiempo. */
export function MusicDnaChart({ data }: { data: { date: string; score: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -24 }}>
        <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#000000" }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: "#000000" }} axisLine={false} tickLine={false} width={24} />
        <Tooltip
          contentStyle={{ fontSize: 12, borderRadius: 0, border: "1px solid #000000" }}
          formatter={(value) => [Number(value).toFixed(1), "Puntuación media"]}
        />
        <Line type="monotone" dataKey="score" stroke="#FF3B00" strokeWidth={2} dot={{ r: 3, fill: "#000000" }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

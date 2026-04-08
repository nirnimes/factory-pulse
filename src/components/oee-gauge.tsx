"use client"

import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts"
import { oeeBgColor, formatOEE } from "@/lib/constants"

interface OEEGaugeProps {
  value: number // 0-1
  size?: number
  label?: string
}

export function OEEGauge({ value, size = 48, label }: OEEGaugeProps) {
  const pct = Math.round(value * 100)
  const color = oeeBgColor(value)

  return (
    <div className="flex flex-col items-center gap-0.5">
      <div style={{ width: size, height: size }} className="relative">
        <RadialBarChart
          width={size}
          height={size}
          cx={size / 2}
          cy={size / 2}
          innerRadius={size * 0.35}
          outerRadius={size * 0.48}
          barSize={size * 0.12}
          data={[{ value: pct }]}
          startAngle={90}
          endAngle={-270}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar
            background={{ fill: "#e4e4e7" }}
            dataKey="value"
            cornerRadius={size * 0.06}
            fill={color}
          />
        </RadialBarChart>
        <span
          className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-bold tabular-nums"
          style={{ color }}
        >
          {formatOEE(value)}
        </span>
      </div>
      {label && <span className="text-[10px] text-zinc-400">{label}</span>}
    </div>
  )
}

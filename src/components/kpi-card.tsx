import { cn } from "@/lib/utils"

interface KPICardProps {
  label: string
  value: string
  subtext?: string
  className?: string
  valueClassName?: string
}

export function KPICard({ label, value, subtext, className, valueClassName }: KPICardProps) {
  return (
    <div className={cn("flex flex-col gap-1 rounded-lg border bg-white px-4 py-3", className)}>
      <span className="text-xs font-medium uppercase tracking-wide text-zinc-400">{label}</span>
      <span className={cn("font-mono text-2xl font-bold tabular-nums text-zinc-900", valueClassName)}>{value}</span>
      {subtext && <span className="text-xs text-zinc-500">{subtext}</span>}
    </div>
  )
}

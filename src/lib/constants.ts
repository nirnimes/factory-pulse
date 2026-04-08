import type { MachineStatus } from "./types"

export const STATUS_COLORS: Record<MachineStatus, { border: string; bg: string; text: string; dot: string }> = {
  running: { border: "border-l-emerald-500", bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  idle: { border: "border-l-zinc-400", bg: "bg-zinc-50", text: "text-zinc-500", dot: "bg-zinc-400" },
  down: { border: "border-l-red-500", bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" },
  setup: { border: "border-l-blue-500", bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-500" },
  maintenance: { border: "border-l-violet-500", bg: "bg-violet-50", text: "text-violet-700", dot: "bg-violet-500" },
  no_operator: { border: "border-l-zinc-400", bg: "bg-zinc-50", text: "text-zinc-500", dot: "bg-zinc-400" },
}

export const STATUS_LABELS: Record<MachineStatus, string> = {
  running: "Running",
  idle: "Idle",
  down: "Down",
  setup: "Setup",
  maintenance: "Maintenance",
  no_operator: "No Operator",
}

export function oeeColor(oee: number): string {
  if (oee < 0.60) return "text-red-600"
  if (oee < 0.75) return "text-amber-600"
  return "text-emerald-600"
}

export function oeeBgColor(oee: number): string {
  if (oee < 0.60) return "#ef4444"
  if (oee < 0.75) return "#f59e0b"
  return "#10b981"
}

export function formatOEE(oee: number): string {
  return `${(oee * 100).toFixed(1)}%`
}

export function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

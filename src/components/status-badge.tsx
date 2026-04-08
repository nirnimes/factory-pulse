import { cn } from "@/lib/utils"
import { STATUS_COLORS, STATUS_LABELS } from "@/lib/constants"
import type { MachineStatus } from "@/lib/types"

export function StatusBadge({ status }: { status: MachineStatus }) {
  const colors = STATUS_COLORS[status]
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", colors.bg, colors.text)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", colors.dot)} />
      {STATUS_LABELS[status]}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: "urgent" | "high" | "normal" | "low" }) {
  const styles = {
    urgent: "bg-red-100 text-red-700",
    high: "bg-amber-100 text-amber-700",
    normal: "bg-zinc-100 text-zinc-600",
    low: "bg-zinc-50 text-zinc-400",
  }
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize", styles[priority])}>
      {priority}
    </span>
  )
}

export function WOStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    planned: "bg-zinc-100 text-zinc-600",
    queued: "bg-blue-50 text-blue-600",
    in_progress: "bg-blue-100 text-blue-700",
    paused: "bg-amber-100 text-amber-700",
    completed: "bg-emerald-100 text-emerald-700",
    on_hold: "bg-amber-100 text-amber-700",
    cancelled: "bg-red-100 text-red-700",
  }
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", styles[status] || styles.planned)}>
      {status.replace(/_/g, " ")}
    </span>
  )
}

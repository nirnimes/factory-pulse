"use client"

import { cn } from "@/lib/utils"
import { STATUS_COLORS, STATUS_LABELS, oeeColor, formatOEE, timeAgo } from "@/lib/constants"
import { OEEGauge } from "@/components/oee-gauge"
import type { MachineWithWorkOrder } from "@/lib/types"

interface MachineStatusTileProps {
  machine: MachineWithWorkOrder
}

export function MachineStatusTile({ machine }: MachineStatusTileProps) {
  const colors = STATUS_COLORS[machine.status]
  const wo = machine.work_order
  const progressPct = wo && wo.target_quantity > 0
    ? Math.round((wo.completed_quantity / wo.target_quantity) * 100)
    : 0

  return (
    <div className={cn("border-l-4 rounded-r-lg bg-white border border-l-0 border-zinc-200 overflow-hidden", colors.border)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-sm text-zinc-900 truncate">{machine.name}</span>
          <span className="text-xs text-zinc-400 font-mono">({machine.machine_code})</span>
        </div>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", colors.bg, colors.text)}>
          <span className={cn("h-1.5 w-1.5 rounded-full", colors.dot)} />
          {STATUS_LABELS[machine.status]}
        </span>
      </div>

      <div className="border-t border-zinc-100" />

      {/* Work Order */}
      <div className="px-4 py-2">
        {wo ? (
          <>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-zinc-700 font-medium truncate">{wo.wo_number}: {wo.product_name}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-2 rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
                {wo.completed_quantity}/{wo.target_quantity} ({progressPct}%)
              </span>
            </div>
          </>
        ) : (
          <span className="text-xs text-zinc-400">No active work order</span>
        )}
      </div>

      <div className="border-t border-zinc-100" />

      {/* Stats Row */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-4">
          {machine.latest_oee != null && (
            <OEEGauge value={machine.latest_oee} size={40} />
          )}
          <div className="flex flex-col">
            <span className="text-xs text-zinc-400">Operator</span>
            <span className="text-xs font-medium text-zinc-700">{machine.current_operator || "—"}</span>
          </div>
        </div>
        <div className="flex gap-4 text-right">
          <div className="flex flex-col">
            <span className="text-xs text-zinc-400">Good</span>
            <span className="font-mono text-sm font-semibold text-emerald-600 tabular-nums">{machine.today_good ?? 0}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-zinc-400">Reject</span>
            <span className="font-mono text-sm font-semibold text-red-500 tabular-nums">{machine.today_reject ?? 0}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-zinc-400">Speed</span>
            <span className="font-mono text-sm font-medium text-zinc-600 tabular-nums">
              {machine.parts_per_minute ? `${machine.parts_per_minute.toFixed(1)}/min` : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-zinc-100 px-4 py-1.5">
        <span className="text-[11px] text-zinc-400">
          {machine.last_log_time ? `Last update: ${timeAgo(machine.last_log_time)}` : "No recent data"}
        </span>
      </div>
    </div>
  )
}

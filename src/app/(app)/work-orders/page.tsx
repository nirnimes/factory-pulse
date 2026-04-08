"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ClipboardText, SquaresFour, Table as TableIcon } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WOStatusBadge, PriorityBadge } from "@/components/status-badge"
import { fetchWorkOrders } from "@/lib/supabase/queries"
import type { WorkOrder } from "@/lib/types"

const kanbanColumns = [
  { status: "planned", label: "Planned", bg: "bg-zinc-50" },
  { status: "in_progress", label: "In Progress", bg: "bg-blue-50" },
  { status: "completed", label: "Completed", bg: "bg-emerald-50" },
  { status: "on_hold", label: "On Hold", bg: "bg-amber-50" },
] as const

function KanbanCard({ wo }: { wo: WorkOrder }) {
  const pct = wo.target_quantity > 0 ? Math.round((wo.completed_quantity / wo.target_quantity) * 100) : 0
  return (
    <Link href={`/work-orders/${wo.id}`} className="block">
      <div className="bg-white rounded-lg border p-3 hover:shadow-sm transition-shadow cursor-pointer">
        <div className="flex items-center justify-between mb-1">
          <span className="font-mono text-xs font-semibold text-zinc-700">{wo.wo_number}</span>
          <PriorityBadge priority={wo.priority} />
        </div>
        <p className="text-sm font-medium text-zinc-900 mb-1">{wo.product_name}</p>
        <p className="text-xs text-zinc-500 mb-2">{wo.customer_name}</p>
        {wo.status === "in_progress" || wo.status === "completed" ? (
          <div className="space-y-1">
            <div className="h-1.5 rounded-full bg-zinc-100 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
            </div>
            <span className="font-mono text-[11px] text-zinc-400">{wo.completed_quantity}/{wo.target_quantity} ({pct}%)</span>
          </div>
        ) : (
          <span className="font-mono text-[11px] text-zinc-400">Target: {wo.target_quantity.toLocaleString("en-IN")}</span>
        )}
      </div>
    </Link>
  )
}

export default function WorkOrdersPage() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([])
  const [view, setView] = useState<"kanban" | "table">("kanban")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchWorkOrders().then(data => { setWorkOrders(data); setLoading(false) })
  }, [])

  if (loading) {
    return <div className="p-6"><div className="animate-pulse space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-48 bg-zinc-200 rounded-lg" />)}</div></div>
  }

  return (
    <div className="p-4 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ClipboardText size={28} weight="bold" className="text-amber-500" />
          <h1 className="text-2xl font-bold">Work Orders</h1>
          <Badge variant="outline" className="font-mono text-xs">{workOrders.length} total</Badge>
        </div>
        <div className="flex gap-1 bg-zinc-100 rounded-lg p-0.5">
          <button
            onClick={() => setView("kanban")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${view === "kanban" ? "bg-white shadow-sm text-zinc-900" : "text-zinc-500 hover:text-zinc-700"}`}
          >
            <SquaresFour size={14} />
            Kanban
          </button>
          <button
            onClick={() => setView("table")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${view === "table" ? "bg-white shadow-sm text-zinc-900" : "text-zinc-500 hover:text-zinc-700"}`}
          >
            <TableIcon size={14} />
            Table
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {view === "kanban" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kanbanColumns.map(col => {
            const items = workOrders.filter(wo =>
              col.status === "planned" ? ["planned", "queued"].includes(wo.status) :
              col.status === "on_hold" ? ["on_hold", "paused", "cancelled"].includes(wo.status) :
              wo.status === col.status
            )
            return (
              <div key={col.status} className={`rounded-lg ${col.bg} p-3 min-h-[200px]`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-zinc-700">{col.label}</h3>
                  <Badge variant="outline" className="text-[10px] h-5">{items.length}</Badge>
                </div>
                <div className="space-y-3">
                  {items.map(wo => <KanbanCard key={wo.id} wo={wo} />)}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Table View */}
      {view === "table" && (
        <div className="bg-white rounded-lg border overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">WO #</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Target</TableHead>
                <TableHead className="text-right">Done</TableHead>
                <TableHead className="text-right">Reject</TableHead>
                <TableHead className="text-right">Yield</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workOrders.map(wo => {
                const yieldPct = wo.completed_quantity > 0 ? ((wo.good_quantity / wo.completed_quantity) * 100).toFixed(1) : "—"
                return (
                  <TableRow key={wo.id} className="cursor-pointer hover:bg-zinc-50">
                    <TableCell>
                      <Link href={`/work-orders/${wo.id}`} className="font-mono text-xs font-semibold text-blue-600 hover:underline">
                        {wo.wo_number}
                      </Link>
                    </TableCell>
                    <TableCell className="font-medium text-sm">{wo.product_name}</TableCell>
                    <TableCell className="text-sm text-zinc-600">{wo.customer_name}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{wo.target_quantity.toLocaleString("en-IN")}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{wo.completed_quantity.toLocaleString("en-IN")}</TableCell>
                    <TableCell className="text-right font-mono text-sm text-red-500">{wo.rejected_quantity}</TableCell>
                    <TableCell className="text-right font-mono text-sm">{yieldPct}%</TableCell>
                    <TableCell><PriorityBadge priority={wo.priority} /></TableCell>
                    <TableCell><WOStatusBadge status={wo.status} /></TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

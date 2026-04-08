"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "@phosphor-icons/react"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { WOStatusBadge, PriorityBadge } from "@/components/status-badge"
import { KPICard } from "@/components/kpi-card"
import { fetchWorkOrderById, fetchProductionLogsForWO } from "@/lib/supabase/queries"
import type { WorkOrder, ProductionLog } from "@/lib/types"

const COLORS = ["#ef4444", "#f59e0b", "#8b5cf6", "#3b82f6", "#a1a1aa"]
const REASON_LABELS: Record<string, string> = {
  dimension_out_of_spec: "Dimension",
  surface_defect: "Surface Defect",
  material_crack: "Material Crack",
  tool_mark: "Tool Mark",
  other: "Other",
}

export default function WorkOrderDetailPage() {
  const params = useParams()
  const [wo, setWO] = useState<WorkOrder | null>(null)
  const [logs, setLogs] = useState<ProductionLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const id = params.id as string
      const [woData, logsData] = await Promise.all([
        fetchWorkOrderById(id),
        fetchProductionLogsForWO(id),
      ])
      setWO(woData)
      setLogs(logsData)
      setLoading(false)
    }
    load()
  }, [params.id])

  if (loading) return <div className="p-6"><div className="animate-pulse h-96 bg-zinc-200 rounded-lg" /></div>
  if (!wo) return <div className="p-6 text-zinc-500">Work order not found</div>

  const pct = wo.target_quantity > 0 ? Math.round((wo.completed_quantity / wo.target_quantity) * 100) : 0
  const yieldPct = wo.completed_quantity > 0 ? ((wo.good_quantity / wo.completed_quantity) * 100).toFixed(1) : "—"

  // Aggregate reject reasons across all logs
  const rejectAgg: Record<string, number> = {}
  for (const log of logs) {
    for (const [reason, count] of Object.entries(log.reject_reasons || {})) {
      rejectAgg[reason] = (rejectAgg[reason] || 0) + count
    }
  }
  const rejectPieData = Object.entries(rejectAgg).map(([name, value]) => ({
    name: REASON_LABELS[name] || name,
    value,
  }))

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Back */}
      <Link href="/work-orders" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-700">
        <ArrowLeft size={16} /> Back to Work Orders
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="font-mono text-xl font-bold">{wo.wo_number}</h1>
            <WOStatusBadge status={wo.status} />
            <PriorityBadge priority={wo.priority} />
          </div>
          <p className="text-lg font-medium text-zinc-900">{wo.product_name}</p>
          <p className="text-sm text-zinc-500">{wo.customer_name} {wo.customer_po ? `— ${wo.customer_po}` : ""}</p>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-white rounded-lg border p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-zinc-700">Progress</span>
          <span className="font-mono text-sm">{wo.completed_quantity}/{wo.target_quantity} ({pct}%)</span>
        </div>
        <div className="h-3 rounded-full bg-zinc-100 overflow-hidden">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard label="Good" value={wo.good_quantity.toLocaleString("en-IN")} valueClassName="text-emerald-600" />
        <KPICard label="Rejected" value={wo.rejected_quantity.toString()} valueClassName="text-red-500" />
        <KPICard label="Yield" value={`${yieldPct}%`} />
        <KPICard label="Production Logs" value={logs.length.toString()} />
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Reject Breakdown */}
        <div className="bg-white rounded-lg border p-4">
          <h2 className="font-semibold text-sm mb-4">Reject Breakdown</h2>
          {rejectPieData.length > 0 ? (
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={rejectPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                    {rejectPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-zinc-400 text-center py-8">No reject data</p>
          )}
        </div>

        {/* Production Log Table */}
        <div className="lg:col-span-2 bg-white rounded-lg border overflow-auto">
          <h2 className="font-semibold text-sm p-4 pb-2">Production Logs</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Operator</TableHead>
                <TableHead>Shift</TableHead>
                <TableHead className="text-right">Good</TableHead>
                <TableHead className="text-right">Reject</TableHead>
                <TableHead>Reject Reasons</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.slice(0, 50).map(log => (
                <TableRow key={log.id}>
                  <TableCell className="font-mono text-xs">
                    {new Date(log.logged_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </TableCell>
                  <TableCell className="text-sm">{log.operator_name}</TableCell>
                  <TableCell className="text-xs capitalize">{log.shift}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-emerald-600">{log.good_count}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-red-500">{log.reject_count}</TableCell>
                  <TableCell className="text-xs text-zinc-500">
                    {Object.entries(log.reject_reasons || {}).map(([r, c]) => `${REASON_LABELS[r] || r}: ${c}`).join(", ") || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}

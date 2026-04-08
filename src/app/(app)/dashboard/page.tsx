"use client"

import { useEffect, useState, useCallback } from "react"
import { Factory, Warning, Heartbeat, Package } from "@phosphor-icons/react"
import { KPICard } from "@/components/kpi-card"
import { MachineStatusTile } from "@/components/machine-status-tile"
import { useRealtimeSubscription } from "@/hooks/use-realtime"
import { useSimulator } from "@/hooks/use-simulator"
import {
  fetchMachinesWithContext,
  fetchPlantOEE,
  fetchTodayProduction,
  fetchActiveDowntime,
} from "@/lib/supabase/queries"
import { formatOEE, oeeColor, timeAgo } from "@/lib/constants"
import type { MachineWithWorkOrder, DowntimeEvent } from "@/lib/types"
import { Skeleton } from "@/components/ui/skeleton"

export default function DashboardPage() {
  const [machines, setMachines] = useState<MachineWithWorkOrder[]>([])
  const [plantOEE, setPlantOEE] = useState<number>(0)
  const [todayProd, setTodayProd] = useState({ good: 0, reject: 0 })
  const [activeDowntime, setActiveDowntime] = useState<(DowntimeEvent & { machines?: { name: string; machine_code: string } })[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    const [m, oee, prod, dt] = await Promise.all([
      fetchMachinesWithContext(),
      fetchPlantOEE(),
      fetchTodayProduction(),
      fetchActiveDowntime(),
    ])
    setMachines(m)
    setPlantOEE(oee)
    setTodayProd(prod)
    setActiveDowntime(dt as typeof activeDowntime)
    setLoading(false)
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Subscribe to real-time changes
  useRealtimeSubscription(["machines", "production_logs", "downtime_events"], loadData)

  // Run machine simulator every 30 seconds
  useSimulator(30000)

  const runningCount = machines.filter(m => m.status === "running").length

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-lg" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* KPI Header Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Machines Running"
          value={`${runningCount} of ${machines.length}`}
          subtext={`${machines.length - runningCount} offline`}
          valueClassName="text-emerald-600"
        />
        <KPICard
          label="Plant OEE"
          value={formatOEE(plantOEE)}
          subtext="Last hour average"
          valueClassName={oeeColor(plantOEE)}
        />
        <KPICard
          label="Today's Production"
          value={todayProd.good.toLocaleString("en-IN")}
          subtext={`${todayProd.reject} rejected`}
        />
        <KPICard
          label="Active Downtime"
          value={activeDowntime.length > 0 ? `${activeDowntime.length} machine${activeDowntime.length > 1 ? "s" : ""}` : "None"}
          subtext={
            activeDowntime.length > 0
              ? `${(activeDowntime[0] as any)?.machines?.machine_code || "—"} (${timeAgo(activeDowntime[0].started_at)})`
              : "All clear"
          }
          valueClassName={activeDowntime.length > 0 ? "text-red-600" : "text-emerald-600"}
        />
      </div>

      {/* Border accent */}
      <div className="h-0.5 bg-amber-500 rounded-full" />

      {/* Machine Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {machines.map(machine => (
          <MachineStatusTile key={machine.id} machine={machine} />
        ))}
      </div>
    </div>
  )
}

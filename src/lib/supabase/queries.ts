import { supabase } from "./client"
import type { Machine, WorkOrder, ProductionLog, DowntimeEvent, OEESnapshot, MachineWithWorkOrder } from "../types"

// ─── Dashboard Queries ────────────────────────────────────

export async function fetchMachinesWithContext(): Promise<MachineWithWorkOrder[]> {
  // Get all machines
  const { data: machines, error } = await supabase
    .from("machines")
    .select("*")
    .order("department", { ascending: true })
    .order("name", { ascending: true })

  if (error || !machines) {
    console.error("Failed to fetch machines:", error)
    return []
  }

  // Get active work orders
  const activeWoIds = machines
    .map(m => m.current_work_order_id)
    .filter(Boolean)

  let workOrders: WorkOrder[] = []
  if (activeWoIds.length > 0) {
    const { data } = await supabase
      .from("work_orders")
      .select("*")
      .in("id", activeWoIds)
    workOrders = data || []
  }

  // Get today's production totals per machine
  const today = new Date().toISOString().split("T")[0]
  const { data: todayLogs } = await supabase
    .from("production_logs")
    .select("machine_id, good_count, reject_count, logged_at")
    .eq("shift_date", today)

  // Get latest OEE per machine (most recent snapshot)
  const { data: latestOEE } = await supabase
    .from("oee_snapshots")
    .select("machine_id, oee, snapshot_time")
    .order("snapshot_time", { ascending: false })
    .limit(8 * 3) // ~3 per machine to ensure coverage

  // Aggregate
  const woMap = new Map(workOrders.map(wo => [wo.id, wo]))
  const todayTotals = new Map<string, { good: number; reject: number; lastLog: string }>()

  for (const log of todayLogs || []) {
    const existing = todayTotals.get(log.machine_id) || { good: 0, reject: 0, lastLog: "" }
    existing.good += log.good_count
    existing.reject += log.reject_count
    if (log.logged_at > existing.lastLog) existing.lastLog = log.logged_at
    todayTotals.set(log.machine_id, existing)
  }

  const oeeMap = new Map<string, number>()
  for (const snap of latestOEE || []) {
    if (!oeeMap.has(snap.machine_id)) {
      oeeMap.set(snap.machine_id, snap.oee)
    }
  }

  return machines.map(machine => {
    const totals = todayTotals.get(machine.id)
    return {
      ...machine,
      work_order: machine.current_work_order_id ? woMap.get(machine.current_work_order_id) || null : null,
      latest_oee: oeeMap.get(machine.id) ?? null,
      today_good: totals?.good ?? 0,
      today_reject: totals?.reject ?? 0,
      parts_per_minute: machine.ideal_cycle_time_seconds ? +(1 / (machine.ideal_cycle_time_seconds / 60)).toFixed(2) : 0,
      last_log_time: totals?.lastLog || null,
    }
  })
}

export async function fetchPlantOEE(): Promise<number> {
  const { data } = await supabase
    .from("oee_snapshots")
    .select("oee")
    .order("snapshot_time", { ascending: false })
    .limit(8)

  if (!data || data.length === 0) return 0
  return data.reduce((sum, s) => sum + s.oee, 0) / data.length
}

export async function fetchTodayProduction(): Promise<{ good: number; reject: number }> {
  const today = new Date().toISOString().split("T")[0]
  const { data } = await supabase
    .from("production_logs")
    .select("good_count, reject_count")
    .eq("shift_date", today)

  if (!data) return { good: 0, reject: 0 }
  return {
    good: data.reduce((s, l) => s + l.good_count, 0),
    reject: data.reduce((s, l) => s + l.reject_count, 0),
  }
}

export async function fetchActiveDowntime(): Promise<DowntimeEvent[]> {
  const { data } = await supabase
    .from("downtime_events")
    .select("*, machines:machine_id(name, machine_code)")
    .is("ended_at", null)
    .order("started_at", { ascending: true })

  return (data || []) as DowntimeEvent[]
}

// ─── OEE Queries ────────────────────────────────────────

export async function fetchOEESnapshots(machineId?: string, days = 7): Promise<OEESnapshot[]> {
  const since = new Date()
  since.setDate(since.getDate() - days)

  let query = supabase
    .from("oee_snapshots")
    .select("*")
    .gte("snapshot_time", since.toISOString())
    .order("snapshot_time", { ascending: true })

  if (machineId) {
    query = query.eq("machine_id", machineId)
  }

  const { data } = await query
  return data || []
}

// ─── Work Order Queries ────────────────────────────────────

export async function fetchWorkOrders(): Promise<WorkOrder[]> {
  const { data } = await supabase
    .from("work_orders")
    .select("*")
    .order("created_at", { ascending: false })

  return data || []
}

export async function fetchWorkOrderById(id: string): Promise<WorkOrder | null> {
  const { data } = await supabase
    .from("work_orders")
    .select("*")
    .eq("id", id)
    .single()

  return data
}

export async function fetchProductionLogsForWO(woId: string): Promise<ProductionLog[]> {
  const { data } = await supabase
    .from("production_logs")
    .select("*")
    .eq("work_order_id", woId)
    .order("logged_at", { ascending: false })

  return data || []
}

// ─── Downtime Queries ────────────────────────────────────

export async function fetchDowntimeEvents(days = 7): Promise<DowntimeEvent[]> {
  const since = new Date()
  since.setDate(since.getDate() - days)

  const { data } = await supabase
    .from("downtime_events")
    .select("*, machines:machine_id(name, machine_code)")
    .gte("started_at", since.toISOString())
    .order("started_at", { ascending: false })

  return (data || []) as DowntimeEvent[]
}

// ─── Handover Queries ────────────────────────────────────

export async function fetchShiftHandovers(limit = 21) {
  const { data } = await supabase
    .from("shift_handovers")
    .select("*")
    .order("shift_date", { ascending: false })
    .order("outgoing_shift", { ascending: false })
    .limit(limit)

  return data || []
}

// ─── Machine List ────────────────────────────────────────

export async function fetchMachines(): Promise<Machine[]> {
  const { data } = await supabase
    .from("machines")
    .select("*")
    .order("department")
    .order("name")

  return data || []
}

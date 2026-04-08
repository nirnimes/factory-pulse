export type MachineStatus = "running" | "idle" | "down" | "setup" | "maintenance" | "no_operator"

export interface Machine {
  id: string
  name: string
  machine_code: string
  type: string
  make: string | null
  model: string | null
  location: string | null
  department: string | null
  ideal_cycle_time_seconds: number
  planned_production_time_hours: number
  status: MachineStatus
  current_work_order_id: string | null
  current_operator: string | null
  last_status_change: string
  created_at: string
}

export interface WorkOrder {
  id: string
  wo_number: string
  product_name: string
  product_code: string | null
  customer_name: string | null
  customer_po: string | null
  machine_id: string | null
  target_quantity: number
  completed_quantity: number
  good_quantity: number
  rejected_quantity: number
  scrap_quantity: number
  operator_name: string | null
  priority: "urgent" | "high" | "normal" | "low"
  scheduled_start: string | null
  scheduled_end: string | null
  actual_start: string | null
  actual_end: string | null
  status: "planned" | "queued" | "in_progress" | "paused" | "completed" | "on_hold" | "cancelled"
  batch_number: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ProductionLog {
  id: string
  work_order_id: string | null
  machine_id: string | null
  operator_name: string
  shift: "morning" | "afternoon" | "night"
  shift_date: string
  good_count: number
  reject_count: number
  scrap_count: number
  reject_reasons: Record<string, number>
  cycle_time_avg_seconds: number | null
  notes: string | null
  logged_at: string
}

export interface DowntimeEvent {
  id: string
  machine_id: string
  work_order_id: string | null
  category: string
  subcategory: string | null
  description: string | null
  started_at: string
  ended_at: string | null
  duration_minutes: number | null
  is_planned: boolean
  reported_by: string | null
  resolved_by: string | null
  root_cause: string | null
  corrective_action: string | null
  created_at: string
}

export interface OEESnapshot {
  id: string
  machine_id: string
  snapshot_time: string
  shift: "morning" | "afternoon" | "night" | null
  planned_time_minutes: number
  run_time_minutes: number
  downtime_minutes: number
  total_count: number
  good_count: number
  reject_count: number
  ideal_cycle_time_seconds: number
  availability: number
  performance: number
  quality: number
  oee: number
  created_at: string
}

export interface ShiftHandover {
  id: string
  shift_date: string
  outgoing_shift: "morning" | "afternoon" | "night"
  incoming_shift: string
  outgoing_operator: string
  plant_summary: string | null
  machines_status: MachineHandoverStatus[]
  total_produced: number
  total_rejected: number
  overall_oee: number
  open_issues: string[]
  safety_notes: string | null
  incoming_acknowledged_by: string | null
  incoming_acknowledged_at: string | null
  created_at: string
}

export interface MachineHandoverStatus {
  machine_id: string
  name: string
  code: string
  status: MachineStatus
  oee: number
  produced: number
  rejected: number
  issues: string | null
}

export interface PLIReport {
  id: string
  pli_scheme: string | null
  reporting_quarter: string
  production_volume_tonnes: number | null
  production_value_inr: number | null
  domestic_value_addition_pct: number | null
  capacity_utilization_pct: number | null
  employment_count: number | null
  incremental_investment_inr: number | null
  quality_certifications: string[]
  export_volume_tonnes: number | null
  export_value_inr: number | null
  status: "draft" | "review" | "submitted" | "approved"
  notes: string | null
  created_at: string
}

// Dashboard aggregated types
export interface MachineWithWorkOrder extends Machine {
  work_order?: WorkOrder | null
  latest_oee?: number | null
  today_good?: number
  today_reject?: number
  parts_per_minute?: number
  last_log_time?: string | null
}

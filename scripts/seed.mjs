// FactoryPulse Seed Script — Generates realistic factory demo data
// Run with: node scripts/seed.mjs

import { createClient } from "@supabase/supabase-js"

const SUPABASE_URL = "https://rzfjbaetefghzirhhqrq.supabase.co"
const SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ6ZmpiYWV0ZWZnaHppcmhocXJxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTU3MTkwNywiZXhwIjoyMDkxMTQ3OTA3fQ.rh3xwgmPzXUKkACsZcGPxOoRb26HR6GIiPixFGgg0x8"

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

// ─── Helpers ──────────────────────────────────────────────
function randomBetween(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min }
function randomFloat(min, max) { return +(Math.random() * (max - min) + min).toFixed(3) }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)] }
function uuid() { return crypto.randomUUID() }
function daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(0, 0, 0, 0)
  return d
}
function shiftHours(shift) {
  if (shift === "morning") return [6, 14]
  if (shift === "afternoon") return [14, 22]
  return [22, 6] // night wraps to next day
}

const operators = [
  "Rajesh Kumar", "Sunil Yadav", "Amit Singh", "Vikram Sharma", "Deepak Verma",
  "Manoj Gupta", "Ravi Patel", "Sanjay Tiwari", "Arun Mehta", "Prakash Joshi",
  "Rakesh Chauhan", "Dinesh Saini"
]

const rejectReasonWeights = [
  { reason: "dimension_out_of_spec", weight: 40 },
  { reason: "surface_defect", weight: 25 },
  { reason: "material_crack", weight: 15 },
  { reason: "tool_mark", weight: 10 },
  { reason: "other", weight: 10 },
]

function pickRejectReasons(rejectCount) {
  if (rejectCount === 0) return {}
  const reasons = {}
  for (let i = 0; i < rejectCount; i++) {
    const roll = randomBetween(1, 100)
    let cum = 0
    for (const r of rejectReasonWeights) {
      cum += r.weight
      if (roll <= cum) {
        reasons[r.reason] = (reasons[r.reason] || 0) + 1
        break
      }
    }
  }
  return reasons
}

// ─── Step 1: Machines ──────────────────────────────────────
const machinesData = [
  { name: "CNC Lathe #1", machine_code: "CNC-L-01", type: "cnc_lathe", make: "Fanuc", model: "α-D21LiB5", location: "Bay 1, Row 1", department: "Machining", ideal_cycle_time_seconds: 45, status: "running" },
  { name: "CNC Lathe #2", machine_code: "CNC-L-02", type: "cnc_lathe", make: "Mazak", model: "QT-250MY", location: "Bay 1, Row 2", department: "Machining", ideal_cycle_time_seconds: 50, status: "running" },
  { name: "CNC Lathe #3", machine_code: "CNC-L-03", type: "cnc_lathe", make: "HMT", model: "Stallion-100", location: "Bay 1, Row 3", department: "Machining", ideal_cycle_time_seconds: 55, status: "down" },
  { name: "Hydraulic Press #1", machine_code: "PRS-H-01", type: "press", make: "Amada", model: "SDE-2020", location: "Bay 2, Row 1", department: "Press Shop", ideal_cycle_time_seconds: 30, status: "running" },
  { name: "Hydraulic Press #2", machine_code: "PRS-H-02", type: "press", make: "Komatsu", model: "H2F300", location: "Bay 2, Row 2", department: "Press Shop", ideal_cycle_time_seconds: 35, status: "setup" },
  { name: "Cylindrical Grinder", machine_code: "GRD-C-01", type: "grinding", make: "Toyoda", model: "GL4Pi-50", location: "Bay 3, Row 1", department: "Finishing", ideal_cycle_time_seconds: 120, status: "running" },
  { name: "Surface Grinder", machine_code: "GRD-S-01", type: "grinding", make: "Okamoto", model: "ACC-63SA", location: "Bay 3, Row 2", department: "Finishing", ideal_cycle_time_seconds: 90, status: "idle" },
  { name: "Assembly Line #1", machine_code: "ASM-01", type: "assembly", make: "Custom", model: "AL-1-2024", location: "Bay 4", department: "Assembly", ideal_cycle_time_seconds: 180, status: "running" },
]

// ─── Step 2: Work Orders ──────────────────────────────────
function buildWorkOrders(machineIds) {
  const now = new Date()
  return [
    // Hyundai — 6 WOs
    { wo_number: "WO-2026-0042", product_name: "Brake Disc BD-200", product_code: "BD-200-REV3", customer_name: "Hyundai Motor India Ltd", customer_po: "HMI-PO-2026-1184", machine_id: machineIds[0], target_quantity: 500, completed_quantity: 342, good_quantity: 334, rejected_quantity: 8, operator_name: "Rajesh Kumar", priority: "high", status: "in_progress", actual_start: daysAgo(3).toISOString(), batch_number: "BD-B042" },
    { wo_number: "WO-2026-0043", product_name: "Hub Assembly HA-150", product_code: "HA-150-REV2", customer_name: "Hyundai Motor India Ltd", customer_po: "HMI-PO-2026-1185", machine_id: machineIds[1], target_quantity: 300, completed_quantity: 187, good_quantity: 182, rejected_quantity: 5, operator_name: "Sunil Yadav", priority: "normal", status: "in_progress", actual_start: daysAgo(2).toISOString(), batch_number: "HA-B043" },
    { wo_number: "WO-2026-0044", product_name: "Steering Knuckle SK-80", product_code: "SK-80-REV1", customer_name: "Hyundai Motor India Ltd", customer_po: "HMI-PO-2026-1186", machine_id: machineIds[2], target_quantity: 200, completed_quantity: 78, good_quantity: 74, rejected_quantity: 4, operator_name: "Amit Singh", priority: "urgent", status: "on_hold", actual_start: daysAgo(4).toISOString(), batch_number: "SK-B044", notes: "On hold due to CNC-L-03 breakdown" },
    { wo_number: "WO-2026-0045", product_name: "Brake Disc BD-200", product_code: "BD-200-REV3", customer_name: "Hyundai Motor India Ltd", customer_po: "HMI-PO-2026-1190", machine_id: null, target_quantity: 800, completed_quantity: 0, good_quantity: 0, rejected_quantity: 0, priority: "normal", status: "planned", batch_number: "BD-B045" },
    { wo_number: "WO-2026-0046", product_name: "Rotor Assembly RA-120", product_code: "RA-120-REV1", customer_name: "Hyundai Motor India Ltd", customer_po: "HMI-PO-2026-1191", machine_id: machineIds[5], target_quantity: 150, completed_quantity: 150, good_quantity: 145, rejected_quantity: 5, operator_name: "Deepak Verma", priority: "normal", status: "completed", actual_start: daysAgo(7).toISOString(), actual_end: daysAgo(4).toISOString(), batch_number: "RA-B046" },
    { wo_number: "WO-2026-0047", product_name: "Caliper Bracket CB-60", product_code: "CB-60-REV2", customer_name: "Hyundai Motor India Ltd", customer_po: "HMI-PO-2026-1192", machine_id: null, target_quantity: 400, completed_quantity: 0, good_quantity: 0, rejected_quantity: 0, priority: "low", status: "planned", batch_number: "CB-B047" },
    // Maruti — 5 WOs
    { wo_number: "WO-2026-0048", product_name: "Gear Shaft GS-50", product_code: "GS-50-REV4", customer_name: "Maruti Suzuki India Ltd", customer_po: "MSIL-PO-2026-3042", machine_id: machineIds[3], target_quantity: 1000, completed_quantity: 723, good_quantity: 708, rejected_quantity: 15, operator_name: "Vikram Sharma", priority: "high", status: "in_progress", actual_start: daysAgo(5).toISOString(), batch_number: "GS-B048" },
    { wo_number: "WO-2026-0049", product_name: "Pinion Gear PG-35", product_code: "PG-35-REV2", customer_name: "Maruti Suzuki India Ltd", customer_po: "MSIL-PO-2026-3043", machine_id: machineIds[4], target_quantity: 600, completed_quantity: 0, good_quantity: 0, rejected_quantity: 0, operator_name: "Manoj Gupta", priority: "normal", status: "queued", batch_number: "PG-B049", notes: "Waiting for PRS-H-02 setup completion" },
    { wo_number: "WO-2026-0050", product_name: "Clutch Housing CH-90", product_code: "CH-90-REV1", customer_name: "Maruti Suzuki India Ltd", customer_po: "MSIL-PO-2026-3044", machine_id: machineIds[7], target_quantity: 250, completed_quantity: 112, good_quantity: 109, rejected_quantity: 3, operator_name: "Ravi Patel", priority: "normal", status: "in_progress", actual_start: daysAgo(2).toISOString(), batch_number: "CH-B050" },
    { wo_number: "WO-2026-0051", product_name: "Gear Shaft GS-50", product_code: "GS-50-REV4", customer_name: "Maruti Suzuki India Ltd", customer_po: "MSIL-PO-2026-3050", machine_id: null, target_quantity: 2000, completed_quantity: 0, good_quantity: 0, rejected_quantity: 0, priority: "normal", status: "planned", batch_number: "GS-B051" },
    { wo_number: "WO-2026-0052", product_name: "Transmission Flange TF-45", product_code: "TF-45-REV3", customer_name: "Maruti Suzuki India Ltd", customer_po: "MSIL-PO-2026-3051", machine_id: machineIds[5], target_quantity: 300, completed_quantity: 300, good_quantity: 291, rejected_quantity: 9, operator_name: "Sanjay Tiwari", priority: "normal", status: "completed", actual_start: daysAgo(6).toISOString(), actual_end: daysAgo(3).toISOString(), batch_number: "TF-B052" },
    // Tata — 4 WOs
    { wo_number: "WO-2026-0053", product_name: "Differential Case DC-70", product_code: "DC-70-REV2", customer_name: "Tata Motors Ltd", customer_po: "TML-PO-2026-5018", machine_id: machineIds[1], target_quantity: 400, completed_quantity: 400, good_quantity: 388, rejected_quantity: 12, operator_name: "Arun Mehta", priority: "normal", status: "completed", actual_start: daysAgo(7).toISOString(), actual_end: daysAgo(5).toISOString(), batch_number: "DC-B053" },
    { wo_number: "WO-2026-0054", product_name: "Axle Shaft AS-110", product_code: "AS-110-REV1", customer_name: "Tata Motors Ltd", customer_po: "TML-PO-2026-5019", machine_id: machineIds[6], target_quantity: 180, completed_quantity: 0, good_quantity: 0, rejected_quantity: 0, priority: "high", status: "planned", batch_number: "AS-B054" },
    { wo_number: "WO-2026-0055", product_name: "Flange Yoke FY-40", product_code: "FY-40-REV3", customer_name: "Tata Motors Ltd", customer_po: "TML-PO-2026-5020", machine_id: machineIds[3], target_quantity: 500, completed_quantity: 500, good_quantity: 487, rejected_quantity: 13, operator_name: "Prakash Joshi", priority: "normal", status: "completed", actual_start: daysAgo(6).toISOString(), actual_end: daysAgo(2).toISOString(), batch_number: "FY-B055" },
    { wo_number: "WO-2026-0056", product_name: "Drive Pinion DP-55", product_code: "DP-55-REV2", customer_name: "Tata Motors Ltd", customer_po: "TML-PO-2026-5021", machine_id: null, target_quantity: 350, completed_quantity: 0, good_quantity: 0, rejected_quantity: 0, priority: "low", status: "planned", batch_number: "DP-B056" },
  ]
}

// ─── Step 3: Production Logs (2000+) ────────────────────
function generateProductionLogs(machines, workOrders) {
  const logs = []
  const shifts = ["morning", "afternoon", "night"]
  const shiftOperators = {
    morning: ["Rajesh Kumar", "Sunil Yadav", "Vikram Sharma", "Deepak Verma"],
    afternoon: ["Amit Singh", "Manoj Gupta", "Ravi Patel", "Sanjay Tiwari"],
    night: ["Arun Mehta", "Prakash Joshi", "Rakesh Chauhan", "Dinesh Saini"],
  }
  // Quality multipliers by shift (morning best, night worst)
  const shiftQuality = { morning: 0.96, afternoon: 0.93, night: 0.88 }

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const date = daysAgo(dayOffset)
    const dateStr = date.toISOString().split("T")[0]

    for (const shift of shifts) {
      const [startH, endH] = shiftHours(shift)
      const qualityMult = shiftQuality[shift]

      for (const machine of machines) {
        // Skip machines only on their actual down/idle day
        if (machine.status === "down" && dayOffset === 0 && Math.random() < 0.5) continue
        if (machine.status === "idle" && dayOffset === 0 && Math.random() < 0.3) continue

        // Find a matching work order for this machine
        const wo = workOrders.find(w => w.machine_id === machine.id && ["in_progress", "completed"].includes(w.status))

        // Generate 10-14 log entries per shift per machine (roughly every 30-45 min)
        const entriesPerShift = randomBetween(10, 14)
        for (let e = 0; e < entriesPerShift; e++) {
          const hour = shift === "night"
            ? (startH + e * 2) % 24
            : startH + e * 2

          const partsPerCycle = 3600 / machine.ideal_cycle_time_seconds
          const logDurationHours = 2
          const maxParts = Math.floor(partsPerCycle * logDurationHours)

          // Apply random efficiency (60-95%)
          const efficiency = randomFloat(0.60, 0.95)
          const goodCount = Math.floor(maxParts * efficiency * qualityMult)
          const rejectRate = randomFloat(0.02, 0.10) * (1 / qualityMult)
          const rejectCount = Math.max(0, Math.floor(goodCount * rejectRate))

          const logTime = new Date(date)
          logTime.setHours(hour, randomBetween(0, 55), 0, 0)

          logs.push({
            work_order_id: wo ? wo.id : null,
            machine_id: machine.id,
            operator_name: pick(shiftOperators[shift]),
            shift,
            shift_date: dateStr,
            good_count: goodCount,
            reject_count: rejectCount,
            scrap_count: Math.random() < 0.15 ? randomBetween(0, 2) : 0,
            reject_reasons: pickRejectReasons(rejectCount),
            cycle_time_avg_seconds: machine.ideal_cycle_time_seconds * randomFloat(0.95, 1.20),
            logged_at: logTime.toISOString(),
          })
        }
      }
    }
  }
  return logs
}

// ─── Step 4: Downtime Events (60+) ─────────────────────
function generateDowntimeEvents(machines) {
  const events = []
  const categories = [
    { cat: "breakdown", weight: 30, subcats: ["spindle_motor_fault", "hydraulic_leak", "electrical_failure", "bearing_failure", "coolant_pump_failure"], durations: [30, 180] },
    { cat: "setup_changeover", weight: 25, subcats: ["tool_change", "fixture_change", "program_change", "material_change"], durations: [15, 60] },
    { cat: "material_shortage", weight: 20, subcats: ["raw_material_delay", "inter_operation_waiting", "supplier_delay", "quality_hold_incoming"], durations: [20, 120] },
    { cat: "planned_maintenance", weight: 15, subcats: ["scheduled_pm", "calibration", "lubrication", "filter_change"], durations: [30, 90], planned: true },
    { cat: "tool_change", weight: 5, subcats: ["insert_change", "drill_replacement", "boring_bar_change"], durations: [5, 20] },
    { cat: "operator_unavailable", weight: 3, subcats: ["break", "training", "absent"], durations: [15, 45] },
    { cat: "power_outage", weight: 2, subcats: ["grid_failure", "transformer_fault"], durations: [10, 60] },
  ]

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const date = daysAgo(dayOffset)
    // 8-12 downtime events per day
    const numEvents = randomBetween(8, 12)
    for (let i = 0; i < numEvents; i++) {
      // Pick category by weight
      const roll = randomBetween(1, 100)
      let cum = 0
      let chosen = categories[0]
      for (const c of categories) {
        cum += c.weight
        if (roll <= cum) { chosen = c; break }
      }

      const machine = pick(machines)
      const startHour = randomBetween(0, 23)
      const startMin = randomBetween(0, 59)
      const duration = randomBetween(chosen.durations[0], chosen.durations[1])

      const startedAt = new Date(date)
      startedAt.setHours(startHour, startMin, 0, 0)
      const endedAt = new Date(startedAt.getTime() + duration * 60 * 1000)

      // For CNC-L-03, add a current ongoing breakdown (for the demo)
      const isOngoing = machine.machine_code === "CNC-L-03" && dayOffset === 0 && chosen.cat === "breakdown"

      events.push({
        machine_id: machine.id,
        category: chosen.cat,
        subcategory: pick(chosen.subcats),
        description: `${pick(chosen.subcats).replace(/_/g, " ")} on ${machine.name}`,
        started_at: startedAt.toISOString(),
        ended_at: isOngoing ? null : endedAt.toISOString(),
        is_planned: chosen.planned || false,
        reported_by: pick(operators),
        resolved_by: isOngoing ? null : pick(operators),
      })
    }
  }

  // Ensure there's one ongoing breakdown for CNC-L-03
  const cncL03 = machines.find(m => m.machine_code === "CNC-L-03")
  const now = new Date()
  const breakdownStart = new Date(now.getTime() - 45 * 60 * 1000) // 45 min ago
  events.push({
    machine_id: cncL03.id,
    category: "material_shortage",
    subcategory: "raw_material_delay",
    description: "Raw material for Steering Knuckle SK-80 not received from supplier. Purchase order pending.",
    started_at: breakdownStart.toISOString(),
    ended_at: null,
    is_planned: false,
    reported_by: "Amit Singh",
    resolved_by: null,
  })

  return events
}

// ─── Step 5: OEE Snapshots (7 days × 24h × 8 machines) ──
function generateOEESnapshots(machines) {
  const snapshots = []
  const shiftOEEBase = { morning: 0.72, afternoon: 0.68, night: 0.61 }

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const date = daysAgo(dayOffset)

    for (let hour = 0; hour < 24; hour++) {
      const shift = hour >= 6 && hour < 14 ? "morning" : hour >= 14 && hour < 22 ? "afternoon" : "night"
      const baseOEE = shiftOEEBase[shift]

      for (const machine of machines) {
        const snapshotTime = new Date(date)
        snapshotTime.setHours(hour, 0, 0, 0)

        // CNC-L-03 has declining OEE
        let machineOEEMod = 0
        if (machine.machine_code === "CNC-L-03") {
          machineOEEMod = -(dayOffset < 3 ? 0.15 : dayOffset < 5 ? 0.08 : 0.02)
        }
        // Better machines get a bump
        if (machine.make === "Fanuc") machineOEEMod += 0.05
        if (machine.make === "Mazak") machineOEEMod += 0.03

        const plannedMin = 60
        const availability = Math.min(1, Math.max(0.4, randomFloat(baseOEE - 0.05, baseOEE + 0.08) + machineOEEMod))
        const performance = Math.min(1, Math.max(0.5, randomFloat(0.82, 0.98)))
        const quality = Math.min(1, Math.max(0.7, randomFloat(0.88, 0.99)))
        const oee = +(availability * performance * quality).toFixed(4)

        const runMin = +(plannedMin * availability).toFixed(1)
        const downtimeMin = +(plannedMin - runMin).toFixed(1)
        const partsPerHour = 3600 / machine.ideal_cycle_time_seconds
        const totalCount = Math.floor(partsPerHour * (runMin / 60) * performance)
        const goodCount = Math.floor(totalCount * quality)
        const rejectCount = totalCount - goodCount

        snapshots.push({
          machine_id: machine.id,
          snapshot_time: snapshotTime.toISOString(),
          shift,
          planned_time_minutes: plannedMin,
          run_time_minutes: runMin,
          downtime_minutes: downtimeMin,
          total_count: totalCount,
          good_count: goodCount,
          reject_count: rejectCount,
          ideal_cycle_time_seconds: machine.ideal_cycle_time_seconds,
          availability,
          performance,
          quality,
          oee,
        })
      }
    }
  }
  return snapshots
}

// ─── Step 6: Shift Handovers (21 = 7 days × 3 shifts) ──
function generateHandovers(machines) {
  const handovers = []
  const shifts = ["morning", "afternoon", "night"]
  const nextShift = { morning: "afternoon", afternoon: "night", night: "morning" }

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const date = daysAgo(dayOffset)
    const dateStr = date.toISOString().split("T")[0]

    for (const shift of shifts) {
      const machinesStatus = machines.map(m => ({
        machine_id: m.id,
        name: m.name,
        code: m.machine_code,
        status: dayOffset === 0 ? m.status : pick(["running", "running", "running", "idle", "running"]),
        oee: randomFloat(0.55, 0.82),
        produced: randomBetween(40, 200),
        rejected: randomBetween(1, 10),
        issues: Math.random() < 0.3 ? pick([
          "Vibration increasing on spindle",
          "Coolant level low",
          "Tool wear approaching limit",
          "Hydraulic pressure fluctuating",
          "Material quality issue from Batch B-2026-103",
        ]) : null,
      }))

      const totalProduced = machinesStatus.reduce((s, m) => s + m.produced, 0)
      const totalRejected = machinesStatus.reduce((s, m) => s + m.rejected, 0)
      const avgOEE = +(machinesStatus.reduce((s, m) => s + m.oee, 0) / machinesStatus.length).toFixed(3)

      const openIssues = machinesStatus.filter(m => m.issues).map(m => `${m.code}: ${m.issues}`)
      if (dayOffset < 2) openIssues.push("CNC-L-03 material shortage — waiting for supplier delivery")

      handovers.push({
        shift_date: dateStr,
        outgoing_shift: shift,
        incoming_shift: nextShift[shift],
        outgoing_operator: pick(operators),
        plant_summary: `${shift.charAt(0).toUpperCase() + shift.slice(1)} shift completed. ${totalProduced} parts produced, ${totalRejected} rejected. ${openIssues.length} open issues.`,
        machines_status: machinesStatus,
        total_produced: totalProduced,
        total_rejected: totalRejected,
        overall_oee: avgOEE,
        open_issues: openIssues,
        safety_notes: Math.random() < 0.3 ? pick([
          "Remind operators to wear safety glasses in grinding area",
          "Forklift traffic near Bay 2 — extra caution needed",
          "Fire extinguisher in Bay 3 due for inspection",
          "New PPE kits distributed",
          null,
        ]) : null,
        incoming_acknowledged_by: pick(operators),
        incoming_acknowledged_at: new Date(date.getTime() + (shift === "morning" ? 14 : shift === "afternoon" ? 22 : 6) * 3600000 + randomBetween(5, 15) * 60000).toISOString(),
      })
    }
  }
  return handovers
}

// ─── Main ─────────────────────────────────────────────────
async function main() {
  console.log("🏭 Seeding FactoryPulse database...\n")

  // Clear existing data
  console.log("Clearing existing data...")
  await supabase.from("oee_snapshots").delete().neq("id", "00000000-0000-0000-0000-000000000000")
  await supabase.from("shift_handovers").delete().neq("id", "00000000-0000-0000-0000-000000000000")
  await supabase.from("production_logs").delete().neq("id", "00000000-0000-0000-0000-000000000000")
  await supabase.from("downtime_events").delete().neq("id", "00000000-0000-0000-0000-000000000000")
  await supabase.from("work_orders").delete().neq("id", "00000000-0000-0000-0000-000000000000")
  await supabase.from("machines").delete().neq("id", "00000000-0000-0000-0000-000000000000")
  await supabase.from("pli_reports").delete().neq("id", "00000000-0000-0000-0000-000000000000")

  // 1. Insert machines
  console.log("Inserting 8 machines...")
  const { data: machines, error: machErr } = await supabase.from("machines").insert(machinesData).select()
  if (machErr) { console.error("Machine insert error:", machErr); return }
  console.log(`  ✓ ${machines.length} machines inserted`)

  // Map machine IDs for work orders
  const machineIds = machines.map(m => m.id)

  // 2. Insert work orders
  console.log("Inserting 15 work orders...")
  const woData = buildWorkOrders(machineIds)
  const { data: workOrders, error: woErr } = await supabase.from("work_orders").insert(woData).select()
  if (woErr) { console.error("WO insert error:", woErr); return }
  console.log(`  ✓ ${workOrders.length} work orders inserted`)

  // Update machines with current_work_order_id
  for (const wo of workOrders.filter(w => w.status === "in_progress" && w.machine_id)) {
    await supabase.from("machines").update({
      current_work_order_id: wo.id,
      current_operator: wo.operator_name
    }).eq("id", wo.machine_id)
  }

  // 3. Insert production logs
  console.log("Generating production logs...")
  const logs = generateProductionLogs(machines, workOrders)
  console.log(`  Generated ${logs.length} logs, inserting in batches...`)
  for (let i = 0; i < logs.length; i += 500) {
    const batch = logs.slice(i, i + 500)
    const { error } = await supabase.from("production_logs").insert(batch)
    if (error) { console.error(`  Batch ${i} error:`, error); return }
    process.stdout.write(`  ✓ ${Math.min(i + 500, logs.length)}/${logs.length}\r`)
  }
  console.log(`  ✓ ${logs.length} production logs inserted`)

  // 4. Insert downtime events
  console.log("Generating downtime events...")
  const downtimeEvents = generateDowntimeEvents(machines)
  const { data: dtData, error: dtErr } = await supabase.from("downtime_events").insert(downtimeEvents).select()
  if (dtErr) { console.error("Downtime insert error:", dtErr); return }
  console.log(`  ✓ ${dtData.length} downtime events inserted`)

  // 5. Insert OEE snapshots
  console.log("Generating OEE snapshots (this takes a moment)...")
  const snapshots = generateOEESnapshots(machines)
  console.log(`  Generated ${snapshots.length} snapshots, inserting in batches...`)
  for (let i = 0; i < snapshots.length; i += 500) {
    const batch = snapshots.slice(i, i + 500)
    const { error } = await supabase.from("oee_snapshots").insert(batch)
    if (error) { console.error(`  Batch ${i} error:`, error); return }
    process.stdout.write(`  ✓ ${Math.min(i + 500, snapshots.length)}/${snapshots.length}\r`)
  }
  console.log(`  ✓ ${snapshots.length} OEE snapshots inserted`)

  // 6. Insert shift handovers
  console.log("Generating shift handovers...")
  const handovers = generateHandovers(machines)
  const { data: hoData, error: hoErr } = await supabase.from("shift_handovers").insert(handovers).select()
  if (hoErr) { console.error("Handover insert error:", hoErr); return }
  console.log(`  ✓ ${hoData.length} shift handovers inserted`)

  // Summary
  console.log("\n✅ Seed complete!")
  console.log(`   Machines: ${machines.length}`)
  console.log(`   Work Orders: ${workOrders.length}`)
  console.log(`   Production Logs: ${logs.length}`)
  console.log(`   Downtime Events: ${dtData.length}`)
  console.log(`   OEE Snapshots: ${snapshots.length}`)
  console.log(`   Shift Handovers: ${hoData.length}`)
}

main().catch(console.error)

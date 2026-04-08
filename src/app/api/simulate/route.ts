import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

function randomBetween(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function getCurrentShift(): "morning" | "afternoon" | "night" {
  const hour = new Date().getHours()
  if (hour >= 6 && hour < 14) return "morning"
  if (hour >= 14 && hour < 22) return "afternoon"
  return "night"
}

const operators: Record<string, string[]> = {
  morning: ["Rajesh Kumar", "Sunil Yadav", "Vikram Sharma", "Deepak Verma"],
  afternoon: ["Amit Singh", "Manoj Gupta", "Ravi Patel", "Sanjay Tiwari"],
  night: ["Arun Mehta", "Prakash Joshi", "Rakesh Chauhan", "Dinesh Saini"],
}

const rejectReasons = [
  "dimension_out_of_spec",
  "surface_defect",
  "material_crack",
  "tool_mark",
  "other",
]

export async function POST() {
  try {
    const shift = getCurrentShift()
    const today = new Date().toISOString().split("T")[0]

    // Get all running machines
    const { data: machines } = await supabase
      .from("machines")
      .select("*")
      .eq("status", "running")

    if (!machines || machines.length === 0) {
      return NextResponse.json({ message: "No running machines" })
    }

    const logs = []
    const oeeUpdates = []

    for (const machine of machines) {
      // Calculate parts produced in this 30-second interval
      const partsPerMinute = 60 / machine.ideal_cycle_time_seconds
      const partsIn30s = partsPerMinute * 0.5
      const efficiency = 0.6 + Math.random() * 0.35 // 60-95%
      const goodCount = Math.max(1, Math.round(partsIn30s * efficiency))
      const rejectCount = Math.random() < 0.15 ? randomBetween(0, 2) : 0

      const rejectObj: Record<string, number> = {}
      for (let i = 0; i < rejectCount; i++) {
        const reason = pick(rejectReasons)
        rejectObj[reason] = (rejectObj[reason] || 0) + 1
      }

      logs.push({
        machine_id: machine.id,
        work_order_id: machine.current_work_order_id,
        operator_name: pick(operators[shift]),
        shift,
        shift_date: today,
        good_count: goodCount,
        reject_count: rejectCount,
        scrap_count: 0,
        reject_reasons: rejectObj,
        cycle_time_avg_seconds: machine.ideal_cycle_time_seconds * (0.95 + Math.random() * 0.15),
        logged_at: new Date().toISOString(),
      })

      // Update work order progress if there is one
      if (machine.current_work_order_id) {
        const { error: rpcError } = await supabase.rpc("increment_wo_counts", {
          wo_id: machine.current_work_order_id,
          good_add: goodCount,
          reject_add: rejectCount,
        })

        if (rpcError) {
          // Fallback: manual update
          const { data: wo } = await supabase.from("work_orders")
            .select("completed_quantity, good_quantity, rejected_quantity")
            .eq("id", machine.current_work_order_id!)
            .single()
          if (wo) {
            await supabase.from("work_orders").update({
              completed_quantity: wo.completed_quantity + goodCount + rejectCount,
              good_quantity: wo.good_quantity + goodCount,
              rejected_quantity: wo.rejected_quantity + rejectCount,
              updated_at: new Date().toISOString(),
            }).eq("id", machine.current_work_order_id!)
          }
        }
      }

      // 5% chance of a downtime event
      if (Math.random() < 0.05) {
        const categories = ["breakdown", "material_shortage", "tool_change", "quality_issue"]
        const cat = pick(categories)
        await supabase.from("downtime_events").insert({
          machine_id: machine.id,
          work_order_id: machine.current_work_order_id,
          category: cat,
          subcategory: cat === "breakdown" ? pick(["spindle_fault", "hydraulic_leak"]) : cat,
          description: `Auto-detected ${cat.replace(/_/g, " ")} on ${machine.name}`,
          started_at: new Date().toISOString(),
          ended_at: new Date(Date.now() + randomBetween(5, 20) * 60000).toISOString(),
          is_planned: false,
          reported_by: "System",
        })
      }
    }

    // Insert production logs
    if (logs.length > 0) {
      await supabase.from("production_logs").insert(logs)
    }

    // Update machine timestamps
    await supabase
      .from("machines")
      .update({ last_status_change: new Date().toISOString() })
      .eq("status", "running")

    return NextResponse.json({
      message: `Simulated ${logs.length} machine updates`,
      machines: logs.length,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Simulation error:", error)
    return NextResponse.json({ error: "Simulation failed" }, { status: 500 })
  }
}

"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { Factory, Plus, Minus, Warning, CheckCircle, X } from "@phosphor-icons/react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { supabase } from "@/lib/supabase/client"
import { fetchMachines } from "@/lib/supabase/queries"
import type { Machine, WorkOrder } from "@/lib/types"

function getCurrentShift(): "morning" | "afternoon" | "night" {
  const hour = new Date().getHours()
  if (hour >= 6 && hour < 14) return "morning"
  if (hour >= 14 && hour < 22) return "afternoon"
  return "night"
}

function shiftTimeRemaining(): string {
  const now = new Date()
  const hour = now.getHours()
  let endHour = hour >= 6 && hour < 14 ? 14 : hour >= 14 && hour < 22 ? 22 : 6
  const end = new Date(now)
  if (endHour <= hour) end.setDate(end.getDate() + 1)
  end.setHours(endHour, 0, 0, 0)
  const diff = end.getTime() - now.getTime()
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  return `${h}h ${m}m`
}

const rejectCategories = [
  { id: "dimension_out_of_spec", label: "Dimension", icon: "📐" },
  { id: "surface_defect", label: "Surface", icon: "👁" },
  { id: "material_crack", label: "Crack", icon: "💔" },
  { id: "tool_mark", label: "Tool Mark", icon: "🔧" },
  { id: "other", label: "Other", icon: "❓" },
]

const downtimeCategories = [
  { id: "breakdown", label: "Breakdown" },
  { id: "material_shortage", label: "Material" },
  { id: "tool_change", label: "Tool Change" },
  { id: "setup_changeover", label: "Setup" },
  { id: "quality_issue", label: "Quality" },
  { id: "operator_unavailable", label: "Operator" },
  { id: "power_outage", label: "Power" },
  { id: "other", label: "Other" },
]

export default function OperatorTerminalPage() {
  const [machines, setMachines] = useState<Machine[]>([])
  const [selectedMachineId, setSelectedMachineId] = useState<string>("")
  const [wo, setWO] = useState<WorkOrder | null>(null)
  const [operatorName, setOperatorName] = useState("Rajesh Kumar")
  const [shiftGood, setShiftGood] = useState(0)
  const [shiftReject, setShiftReject] = useState(0)
  const [loading, setLoading] = useState(true)

  // Dialog states
  const [goodDialog, setGoodDialog] = useState(false)
  const [rejectDialog, setRejectDialog] = useState(false)
  const [downtimeDialog, setDowntimeDialog] = useState(false)
  const [goodCount, setGoodCount] = useState(0)
  const [rejectCount, setRejectCount] = useState(0)
  const [rejectReason, setRejectReason] = useState("")
  const [downtimeCategory, setDowntimeCategory] = useState("")
  const [downtimeDesc, setDowntimeDesc] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)

  const shift = getCurrentShift()

  useEffect(() => {
    fetchMachines().then(m => {
      setMachines(m)
      if (m.length > 0) setSelectedMachineId(m[0].id)
      setLoading(false)
    })
  }, [])

  // Load WO when machine changes
  useEffect(() => {
    if (!selectedMachineId) return
    const machine = machines.find(m => m.id === selectedMachineId)
    if (machine?.current_work_order_id) {
      supabase.from("work_orders").select("*").eq("id", machine.current_work_order_id).single()
        .then(({ data }) => setWO(data))
    } else {
      setWO(null)
    }
  }, [selectedMachineId, machines])

  // Load shift totals
  useEffect(() => {
    if (!selectedMachineId) return
    const today = new Date().toISOString().split("T")[0]
    supabase.from("production_logs")
      .select("good_count, reject_count")
      .eq("machine_id", selectedMachineId)
      .eq("shift_date", today)
      .eq("shift", shift)
      .then(({ data }) => {
        if (data) {
          setShiftGood(data.reduce((s, l) => s + l.good_count, 0))
          setShiftReject(data.reduce((s, l) => s + l.reject_count, 0))
        }
      })
  }, [selectedMachineId, shift])

  const showFlash = (msg: string) => {
    setFlash(msg)
    setTimeout(() => setFlash(null), 2000)
  }

  const submitGood = async () => {
    if (goodCount <= 0) return
    setSubmitting(true)
    const today = new Date().toISOString().split("T")[0]
    await supabase.from("production_logs").insert({
      machine_id: selectedMachineId,
      work_order_id: wo?.id || null,
      operator_name: operatorName,
      shift,
      shift_date: today,
      good_count: goodCount,
      reject_count: 0,
      logged_at: new Date().toISOString(),
    })
    if (wo) {
      await supabase.rpc("increment_wo_counts", { wo_id: wo.id, good_add: goodCount, reject_add: 0 })
    }
    setShiftGood(prev => prev + goodCount)
    setGoodCount(0)
    setGoodDialog(false)
    setSubmitting(false)
    showFlash(`+${goodCount} good parts logged`)
  }

  const submitReject = async () => {
    if (rejectCount <= 0 || !rejectReason) return
    setSubmitting(true)
    const today = new Date().toISOString().split("T")[0]
    await supabase.from("production_logs").insert({
      machine_id: selectedMachineId,
      work_order_id: wo?.id || null,
      operator_name: operatorName,
      shift,
      shift_date: today,
      good_count: 0,
      reject_count: rejectCount,
      reject_reasons: { [rejectReason]: rejectCount },
      logged_at: new Date().toISOString(),
    })
    if (wo) {
      await supabase.rpc("increment_wo_counts", { wo_id: wo.id, good_add: 0, reject_add: rejectCount })
    }
    setShiftReject(prev => prev + rejectCount)
    setRejectCount(0)
    setRejectReason("")
    setRejectDialog(false)
    setSubmitting(false)
    showFlash(`${rejectCount} rejects logged`)
  }

  const submitDowntime = async () => {
    if (!downtimeCategory) return
    setSubmitting(true)
    await supabase.from("downtime_events").insert({
      machine_id: selectedMachineId,
      work_order_id: wo?.id || null,
      category: downtimeCategory,
      description: downtimeDesc || `${downtimeCategory.replace(/_/g, " ")} reported by ${operatorName}`,
      started_at: new Date().toISOString(),
      is_planned: false,
      reported_by: operatorName,
    })
    setDowntimeCategory("")
    setDowntimeDesc("")
    setDowntimeDialog(false)
    setSubmitting(false)
    showFlash("Downtime reported")
  }

  const selectedMachine = machines.find(m => m.id === selectedMachineId)
  const pct = wo && wo.target_quantity > 0 ? Math.round((wo.completed_quantity / wo.target_quantity) * 100) : 0

  if (loading) return <div className="min-h-[100dvh] flex items-center justify-center bg-white"><div className="animate-pulse h-96 w-full max-w-md bg-zinc-200 rounded-lg" /></div>

  return (
    <div className="min-h-[100dvh] bg-white flex flex-col">
      {/* Flash notification */}
      {flash && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-6 py-3 rounded-lg shadow-lg text-sm font-medium animate-in fade-in slide-in-from-top-2">
          <CheckCircle size={18} className="inline mr-2" weight="bold" />{flash}
        </div>
      )}

      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-zinc-900 text-white">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Factory size={20} weight="bold" className="text-amber-400" />
          <span className="font-bold text-sm">FactoryPulse</span>
        </Link>
        <div className="flex items-center gap-3">
          <Select value={selectedMachineId} onValueChange={(v) => v && setSelectedMachineId(v)}>
            <SelectTrigger className="w-[180px] h-9 bg-zinc-800 border-zinc-700 text-white text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {machines.map(m => (
                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Badge className="bg-amber-500 text-white capitalize">{shift} Shift</Badge>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col p-4 gap-4 max-w-2xl mx-auto w-full">
        {/* Current WO */}
        <div className="bg-zinc-50 rounded-xl p-5 border">
          {wo ? (
            <>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-zinc-500">{wo.wo_number}</span>
                <span className="text-xs text-zinc-400">{wo.customer_name}</span>
              </div>
              <p className="text-xl font-bold text-zinc-900 mb-3">{wo.product_name}</p>
              <div className="text-center mb-3">
                <span className="font-mono text-5xl font-bold tabular-nums text-zinc-900">{wo.completed_quantity}</span>
                <span className="font-mono text-2xl text-zinc-400"> / {wo.target_quantity}</span>
              </div>
              <div className="h-3 rounded-full bg-zinc-200 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs text-zinc-400 mt-1 block text-right">{pct}% complete</span>
            </>
          ) : (
            <p className="text-center text-zinc-400 py-8">No active work order on this machine</p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setGoodDialog(true)}
            className="flex flex-col items-center justify-center gap-2 h-20 rounded-xl bg-emerald-600 text-white font-bold text-base active:scale-[0.96] transition-transform touch-manipulation"
          >
            <Plus size={24} weight="bold" />
            Log Good Parts
          </button>
          <button
            onClick={() => setRejectDialog(true)}
            className="flex flex-col items-center justify-center gap-2 h-20 rounded-xl bg-red-600 text-white font-bold text-base active:scale-[0.96] transition-transform touch-manipulation"
          >
            <Minus size={24} weight="bold" />
            Log Rejects
          </button>
          <button
            onClick={() => setDowntimeDialog(true)}
            className="flex flex-col items-center justify-center gap-2 h-20 rounded-xl bg-amber-500 text-white font-bold text-base active:scale-[0.96] transition-transform col-span-2 touch-manipulation"
          >
            <Warning size={24} weight="bold" />
            Report Downtime
          </button>
        </div>

        {/* Shift Stats */}
        <div className="grid grid-cols-3 gap-3 mt-auto pb-4">
          <div className="bg-zinc-50 rounded-xl p-4 text-center border">
            <span className="text-xs text-zinc-400 block">Shift Good</span>
            <span className="font-mono text-2xl font-bold text-emerald-600">{shiftGood}</span>
          </div>
          <div className="bg-zinc-50 rounded-xl p-4 text-center border">
            <span className="text-xs text-zinc-400 block">Shift Reject</span>
            <span className="font-mono text-2xl font-bold text-red-500">{shiftReject}</span>
          </div>
          <div className="bg-zinc-50 rounded-xl p-4 text-center border">
            <span className="text-xs text-zinc-400 block">Time Left</span>
            <span className="font-mono text-2xl font-bold text-zinc-700">{shiftTimeRemaining()}</span>
          </div>
        </div>
      </div>

      {/* Good Parts Dialog */}
      <Dialog open={goodDialog} onOpenChange={setGoodDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Log Good Parts</DialogTitle></DialogHeader>
          <div className="text-center py-4">
            <span className="font-mono text-5xl font-bold text-emerald-600">{goodCount}</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 5, 10, 50].map(n => (
              <button key={n} onClick={() => setGoodCount(prev => prev + n)}
                className="h-14 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-lg border border-emerald-200 active:scale-[0.96] transition-transform">
                +{n}
              </button>
            ))}
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => setGoodCount(0)} className="flex-1 h-12 rounded-lg border text-zinc-500 font-medium">Clear</button>
            <button onClick={submitGood} disabled={goodCount <= 0 || submitting}
              className="flex-1 h-12 rounded-lg bg-emerald-600 text-white font-bold disabled:opacity-50 active:scale-[0.96] transition-transform">
              {submitting ? "Saving..." : "Submit"}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialog} onOpenChange={setRejectDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Log Rejects</DialogTitle></DialogHeader>
          <div className="text-center py-3">
            <span className="font-mono text-4xl font-bold text-red-500">{rejectCount}</span>
          </div>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {[1, 2, 5, 10].map(n => (
              <button key={n} onClick={() => setRejectCount(prev => prev + n)}
                className="h-12 rounded-lg bg-red-50 text-red-700 font-bold border border-red-200 active:scale-[0.96] transition-transform">
                +{n}
              </button>
            ))}
          </div>
          <p className="text-sm font-medium mb-2">Reason:</p>
          <div className="grid grid-cols-3 gap-2">
            {rejectCategories.map(cat => (
              <button key={cat.id} onClick={() => setRejectReason(cat.id)}
                className={`h-14 rounded-lg border text-xs font-medium flex flex-col items-center justify-center gap-0.5 active:scale-[0.96] transition-all ${rejectReason === cat.id ? "bg-red-100 border-red-400 text-red-700" : "bg-zinc-50 border-zinc-200"}`}>
                <span className="text-lg">{cat.icon}</span>
                {cat.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => { setRejectCount(0); setRejectReason("") }} className="flex-1 h-12 rounded-lg border text-zinc-500 font-medium">Clear</button>
            <button onClick={submitReject} disabled={rejectCount <= 0 || !rejectReason || submitting}
              className="flex-1 h-12 rounded-lg bg-red-600 text-white font-bold disabled:opacity-50 active:scale-[0.96] transition-transform">
              {submitting ? "Saving..." : "Submit"}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Downtime Dialog */}
      <Dialog open={downtimeDialog} onOpenChange={setDowntimeDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Report Downtime</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {downtimeCategories.map(cat => (
              <button key={cat.id} onClick={() => setDowntimeCategory(cat.id)}
                className={`h-14 rounded-lg border text-sm font-medium active:scale-[0.96] transition-all ${downtimeCategory === cat.id ? "bg-amber-100 border-amber-400 text-amber-700" : "bg-zinc-50 border-zinc-200"}`}>
                {cat.label}
              </button>
            ))}
          </div>
          <Textarea
            placeholder="Description (optional)"
            value={downtimeDesc}
            onChange={e => setDowntimeDesc(e.target.value)}
            className="mt-3"
          />
          <button onClick={submitDowntime} disabled={!downtimeCategory || submitting}
            className="w-full h-12 rounded-lg bg-amber-500 text-white font-bold disabled:opacity-50 active:scale-[0.96] transition-transform mt-2">
            {submitting ? "Reporting..." : "Report Downtime"}
          </button>
        </DialogContent>
      </Dialog>
    </div>
  )
}

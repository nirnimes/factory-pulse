"use client"

import { useEffect, useState } from "react"
import { ArrowsLeftRight, CheckCircle, WarningCircle } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { KPICard } from "@/components/kpi-card"
import { StatusBadge } from "@/components/status-badge"
import { fetchShiftHandovers, fetchMachinesWithContext } from "@/lib/supabase/queries"
import { supabase } from "@/lib/supabase/client"
import { formatOEE, oeeColor } from "@/lib/constants"
import type { ShiftHandover, MachineWithWorkOrder, MachineHandoverStatus } from "@/lib/types"

function getCurrentShift(): "morning" | "afternoon" | "night" {
  const hour = new Date().getHours()
  if (hour >= 6 && hour < 14) return "morning"
  if (hour >= 14 && hour < 22) return "afternoon"
  return "night"
}

const nextShiftMap: Record<string, string> = { morning: "afternoon", afternoon: "night", night: "morning" }

export default function HandoverPage() {
  const [handovers, setHandovers] = useState<ShiftHandover[]>([])
  const [machines, setMachines] = useState<MachineWithWorkOrder[]>([])
  const [loading, setLoading] = useState(true)

  // Form state
  const [showForm, setShowForm] = useState(false)
  const [openIssues, setOpenIssues] = useState("")
  const [safetyNotes, setSafetyNotes] = useState("")
  const [operatorName, setOperatorName] = useState("")
  const [submitting, setSubmitting] = useState(false)

  // Acknowledge state
  const [ackDialog, setAckDialog] = useState(false)
  const [ackName, setAckName] = useState("")
  const [ackHandover, setAckHandover] = useState<ShiftHandover | null>(null)

  // Detail view
  const [selectedHandover, setSelectedHandover] = useState<ShiftHandover | null>(null)

  const currentShift = getCurrentShift()

  useEffect(() => {
    Promise.all([fetchShiftHandovers(21), fetchMachinesWithContext()]).then(([h, m]) => {
      setHandovers(h as ShiftHandover[])
      setMachines(m)
      setLoading(false)
    })
  }, [])

  const latestHandover = handovers[0]
  const totalProduced = machines.reduce((s, m) => s + (m.today_good || 0), 0)
  const totalRejected = machines.reduce((s, m) => s + (m.today_reject || 0), 0)
  const avgOEE = machines.length > 0
    ? machines.filter(m => m.latest_oee != null).reduce((s, m) => s + (m.latest_oee || 0), 0) / machines.filter(m => m.latest_oee != null).length
    : 0
  const runningCount = machines.filter(m => m.status === "running").length

  const submitHandover = async () => {
    if (!operatorName.trim()) return
    setSubmitting(true)

    const today = new Date().toISOString().split("T")[0]
    const machinesStatus: MachineHandoverStatus[] = machines.map(m => ({
      machine_id: m.id,
      name: m.name,
      code: m.machine_code,
      status: m.status,
      oee: m.latest_oee || 0,
      produced: m.today_good || 0,
      rejected: m.today_reject || 0,
      issues: null,
    }))

    const autoIssues: string[] = []
    for (const m of machines) {
      if (m.status === "down") autoIssues.push(`${m.machine_code}: Machine is down`)
      if (m.latest_oee != null && m.latest_oee < 0.5) autoIssues.push(`${m.machine_code}: Low OEE (${formatOEE(m.latest_oee)})`)
    }
    if (openIssues.trim()) autoIssues.push(...openIssues.split("\n").filter(Boolean))

    const { error } = await supabase.from("shift_handovers").insert({
      shift_date: today,
      outgoing_shift: currentShift,
      incoming_shift: nextShiftMap[currentShift],
      outgoing_operator: operatorName,
      plant_summary: `${currentShift.charAt(0).toUpperCase() + currentShift.slice(1)} shift completed. ${totalProduced} parts produced, ${totalRejected} rejected. ${autoIssues.length} open issues.`,
      machines_status: machinesStatus,
      total_produced: totalProduced,
      total_rejected: totalRejected,
      overall_oee: +avgOEE.toFixed(3),
      open_issues: autoIssues,
      safety_notes: safetyNotes || null,
    })

    if (!error) {
      const updated = await fetchShiftHandovers(21)
      setHandovers(updated as ShiftHandover[])
      setShowForm(false)
      setOpenIssues("")
      setSafetyNotes("")
      setOperatorName("")
    }
    setSubmitting(false)
  }

  const acknowledgeHandover = async () => {
    if (!ackHandover || !ackName.trim()) return
    await supabase.from("shift_handovers").update({
      incoming_acknowledged_by: ackName,
      incoming_acknowledged_at: new Date().toISOString(),
    }).eq("id", ackHandover.id)
    const updated = await fetchShiftHandovers(21)
    setHandovers(updated as ShiftHandover[])
    setAckDialog(false)
    setAckName("")
    setAckHandover(null)
  }

  if (loading) return <div className="p-6"><div className="animate-pulse space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-32 bg-zinc-200 rounded-lg" />)}</div></div>

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <ArrowsLeftRight size={28} weight="bold" className="text-amber-500" />
          <h1 className="text-2xl font-bold">Shift Handover</h1>
          <Badge className="capitalize bg-amber-100 text-amber-700">{currentShift} Shift</Badge>
        </div>
        <Button onClick={() => setShowForm(true)} className="bg-amber-500 hover:bg-amber-600 text-white">
          Submit Handover
        </Button>
      </div>

      {/* Current Shift KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard label="Machines Running" value={`${runningCount} of ${machines.length}`} valueClassName="text-emerald-600" />
        <KPICard label="Produced" value={totalProduced.toLocaleString("en-IN")} />
        <KPICard label="Rejected" value={totalRejected.toString()} valueClassName="text-red-500" />
        <KPICard label="Overall OEE" value={formatOEE(avgOEE)} valueClassName={oeeColor(avgOEE)} />
      </div>

      {/* Machine Status Table */}
      <div className="bg-white rounded-lg border overflow-auto">
        <h2 className="font-semibold text-sm p-4 pb-2">Current Machine Status</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Machine</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Work Order</TableHead>
              <TableHead className="text-right">Produced</TableHead>
              <TableHead className="text-right">Rejected</TableHead>
              <TableHead className="text-right">OEE</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {machines.map(m => (
              <TableRow key={m.id}>
                <TableCell className="font-medium text-sm">{m.name} <span className="text-zinc-400 text-xs">({m.machine_code})</span></TableCell>
                <TableCell><StatusBadge status={m.status} /></TableCell>
                <TableCell className="text-sm text-zinc-600">{m.work_order?.wo_number || "—"}</TableCell>
                <TableCell className="text-right font-mono text-sm">{m.today_good || 0}</TableCell>
                <TableCell className="text-right font-mono text-sm text-red-500">{m.today_reject || 0}</TableCell>
                <TableCell className={`text-right font-mono text-sm ${m.latest_oee != null ? oeeColor(m.latest_oee) : ""}`}>
                  {m.latest_oee != null ? formatOEE(m.latest_oee) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Handover History */}
      <div className="bg-white rounded-lg border p-4">
        <h2 className="font-semibold text-sm mb-3">Handover History</h2>
        <div className="space-y-2">
          {handovers.map(h => (
            <div key={h.id}
              className="flex items-center justify-between py-3 px-3 border rounded-lg hover:bg-zinc-50 cursor-pointer transition-colors"
              onClick={() => setSelectedHandover(h)}
            >
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="capitalize text-xs">{h.outgoing_shift}</Badge>
                <div>
                  <span className="text-sm font-medium">{new Date(h.shift_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                  <span className="text-xs text-zinc-400 ml-2">by {h.outgoing_operator}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-zinc-500">{h.total_produced} parts | OEE {formatOEE(h.overall_oee)}</span>
                {h.incoming_acknowledged_by ? (
                  <CheckCircle size={18} className="text-emerald-500" weight="fill" />
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); setAckHandover(h); setAckDialog(true) }}
                    className="text-xs text-amber-600 font-medium hover:underline"
                  >
                    Acknowledge
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Submit Handover Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Submit Shift Handover</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Your Name</label>
              <Input value={operatorName} onChange={e => setOperatorName(e.target.value)} placeholder="e.g., Rajesh Kumar" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Open Issues (one per line)</label>
              <Textarea value={openIssues} onChange={e => setOpenIssues(e.target.value)} placeholder="CNC-L-03 material shortage&#10;Hydraulic press needs calibration" rows={4} />
              {machines.some(m => m.status === "down") && (
                <p className="text-xs text-red-500 mt-1">
                  <WarningCircle size={12} className="inline mr-1" />
                  Auto-detected: {machines.filter(m => m.status === "down").map(m => `${m.machine_code} is down`).join(", ")}
                </p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Safety Notes</label>
              <Textarea value={safetyNotes} onChange={e => setSafetyNotes(e.target.value)} placeholder="Any safety observations for the next shift..." rows={2} />
            </div>
            <Button onClick={submitHandover} disabled={!operatorName.trim() || submitting} className="w-full bg-amber-500 hover:bg-amber-600">
              {submitting ? "Submitting..." : "Submit Handover"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Acknowledge Dialog */}
      <Dialog open={ackDialog} onOpenChange={setAckDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Acknowledge Handover</DialogTitle></DialogHeader>
          <p className="text-sm text-zinc-600">
            Acknowledging handover from <span className="font-medium">{ackHandover?.outgoing_operator}</span> ({ackHandover?.outgoing_shift} shift, {ackHandover?.shift_date})
          </p>
          <Input value={ackName} onChange={e => setAckName(e.target.value)} placeholder="Your name" />
          <Button onClick={acknowledgeHandover} disabled={!ackName.trim()} className="w-full bg-emerald-600 hover:bg-emerald-700">
            I Acknowledge
          </Button>
        </DialogContent>
      </Dialog>

      {/* Handover Detail Dialog */}
      <Dialog open={!!selectedHandover} onOpenChange={() => setSelectedHandover(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Handover — {selectedHandover?.shift_date} ({selectedHandover?.outgoing_shift} shift)
            </DialogTitle>
          </DialogHeader>
          {selectedHandover && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-xs text-zinc-400">Outgoing Operator</span><p className="text-sm font-medium">{selectedHandover.outgoing_operator}</p></div>
                <div><span className="text-xs text-zinc-400">Acknowledged By</span><p className="text-sm font-medium">{selectedHandover.incoming_acknowledged_by || "Not yet"}</p></div>
                <div><span className="text-xs text-zinc-400">Total Produced</span><p className="font-mono text-sm">{selectedHandover.total_produced}</p></div>
                <div><span className="text-xs text-zinc-400">Overall OEE</span><p className={`font-mono text-sm ${oeeColor(selectedHandover.overall_oee)}`}>{formatOEE(selectedHandover.overall_oee)}</p></div>
              </div>
              {selectedHandover.plant_summary && (
                <div><span className="text-xs text-zinc-400">Summary</span><p className="text-sm">{selectedHandover.plant_summary}</p></div>
              )}
              {selectedHandover.open_issues && selectedHandover.open_issues.length > 0 && (
                <div>
                  <span className="text-xs text-zinc-400">Open Issues</span>
                  <ul className="list-disc list-inside text-sm space-y-0.5 mt-1">
                    {selectedHandover.open_issues.map((issue, i) => <li key={i} className="text-red-600">{issue}</li>)}
                  </ul>
                </div>
              )}
              {selectedHandover.safety_notes && (
                <div><span className="text-xs text-zinc-400">Safety Notes</span><p className="text-sm text-amber-700">{selectedHandover.safety_notes}</p></div>
              )}
              {/* Machine status table */}
              {Array.isArray(selectedHandover.machines_status) && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Machine</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Produced</TableHead>
                      <TableHead className="text-right">OEE</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedHandover.machines_status.map((ms, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-sm">{ms.name} <span className="text-zinc-400 text-xs">({ms.code})</span></TableCell>
                        <TableCell><StatusBadge status={ms.status} /></TableCell>
                        <TableCell className="text-right font-mono text-sm">{ms.produced}</TableCell>
                        <TableCell className={`text-right font-mono text-sm ${oeeColor(ms.oee)}`}>{formatOEE(ms.oee)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

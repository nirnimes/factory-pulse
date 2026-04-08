"use client"

import { useEffect, useState, useRef } from "react"
import { FileText, DownloadSimple, Plus, Check, Clock, Warning } from "@phosphor-icons/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { supabase } from "@/lib/supabase/client"
import type { PLIReport } from "@/lib/types"

const PLI_SCHEMES = [
  { id: "auto_components", label: "Auto Components" },
  { id: "steel", label: "Specialty Steel" },
  { id: "pharma", label: "Pharmaceuticals" },
  { id: "electronics", label: "Electronics & IT Hardware" },
]

const QUARTERS = [
  "2025-Q1", "2025-Q2", "2025-Q3", "2025-Q4",
  "2026-Q1", "2026-Q2", "2026-Q3", "2026-Q4",
  "2027-Q1", "2027-Q2", "2027-Q3", "2027-Q4",
]

const STATUS_STYLES: Record<string, { bg: string; icon: typeof Check }> = {
  draft: { bg: "bg-zinc-100 text-zinc-600", icon: Clock },
  review: { bg: "bg-amber-100 text-amber-700", icon: Clock },
  submitted: { bg: "bg-blue-100 text-blue-700", icon: Check },
  approved: { bg: "bg-emerald-100 text-emerald-700", icon: Check },
}

export default function PLIReportsPage() {
  const [reports, setReports] = useState<PLIReport[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [selectedReport, setSelectedReport] = useState<PLIReport | null>(null)
  const [showPreview, setShowPreview] = useState(false)

  // Form state
  const [form, setForm] = useState({
    pli_scheme: "auto_components",
    reporting_quarter: "2026-Q1",
    production_volume_tonnes: "",
    production_value_inr: "",
    domestic_value_addition_pct: "",
    capacity_utilization_pct: "",
    employment_count: "",
    incremental_investment_inr: "",
    quality_certifications: "IATF 16949, ISO 9001:2015",
    export_volume_tonnes: "",
    export_value_inr: "",
    notes: "",
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadReports()
  }, [])

  async function loadReports() {
    const { data } = await supabase.from("pli_reports").select("*").order("reporting_quarter", { ascending: false })
    setReports((data || []) as PLIReport[])
    setLoading(false)
  }

  // Auto-populate from production data
  async function autoPopulate() {
    const { data: logs } = await supabase.from("production_logs").select("good_count, reject_count, operator_name")
    if (!logs) return

    const totalGood = logs.reduce((s, l) => s + l.good_count, 0)
    const uniqueOperators = new Set(logs.map(l => l.operator_name))

    // Approximate: 1 part = 0.5 kg for auto components
    const volumeTonnes = +((totalGood * 0.5) / 1000).toFixed(2)
    // Approximate: INR 150 per part
    const valueINR = totalGood * 150
    // Calculate capacity utilization from OEE
    const { data: oee } = await supabase.from("oee_snapshots").select("oee").order("snapshot_time", { ascending: false }).limit(100)
    const avgOEE = oee && oee.length > 0 ? oee.reduce((s, o) => s + o.oee, 0) / oee.length : 0.65

    setForm(prev => ({
      ...prev,
      production_volume_tonnes: volumeTonnes.toString(),
      production_value_inr: valueINR.toString(),
      capacity_utilization_pct: (avgOEE * 100).toFixed(1),
      employment_count: uniqueOperators.size.toString(),
      domestic_value_addition_pct: "62.5",
    }))
  }

  const createReport = async () => {
    setSubmitting(true)
    const { error } = await supabase.from("pli_reports").insert({
      pli_scheme: form.pli_scheme,
      reporting_quarter: form.reporting_quarter,
      production_volume_tonnes: form.production_volume_tonnes ? +form.production_volume_tonnes : null,
      production_value_inr: form.production_value_inr ? +form.production_value_inr : null,
      domestic_value_addition_pct: form.domestic_value_addition_pct ? +form.domestic_value_addition_pct : null,
      capacity_utilization_pct: form.capacity_utilization_pct ? +form.capacity_utilization_pct : null,
      employment_count: form.employment_count ? +form.employment_count : null,
      incremental_investment_inr: form.incremental_investment_inr ? +form.incremental_investment_inr : null,
      quality_certifications: form.quality_certifications.split(",").map(s => s.trim()).filter(Boolean),
      export_volume_tonnes: form.export_volume_tonnes ? +form.export_volume_tonnes : null,
      export_value_inr: form.export_value_inr ? +form.export_value_inr : null,
      notes: form.notes || null,
      status: "draft",
    })
    if (!error) {
      await loadReports()
      setShowCreate(false)
    }
    setSubmitting(false)
  }

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("pli_reports").update({ status }).eq("id", id)
    await loadReports()
  }

  if (loading) return <div className="p-6"><div className="animate-pulse space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-32 bg-zinc-200 rounded-lg" />)}</div></div>

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <FileText size={28} weight="bold" className="text-amber-500" />
          <h1 className="text-2xl font-bold">PLI Reports</h1>
        </div>
        <Button onClick={() => { setShowCreate(true); autoPopulate() }} className="bg-amber-500 hover:bg-amber-600 text-white">
          <Plus size={16} className="mr-1" /> Generate Report
        </Button>
      </div>

      {/* Quarter Status Grid */}
      <div className="bg-white rounded-lg border p-4">
        <h2 className="font-semibold text-sm mb-4">PLI Compliance Status — Auto Components</h2>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {QUARTERS.map(q => {
            const report = reports.find(r => r.reporting_quarter === q && r.pli_scheme === "auto_components")
            const status = report?.status || "not_started"
            const styles = status === "not_started"
              ? { bg: "bg-zinc-50 border-dashed border-zinc-300", icon: Warning }
              : STATUS_STYLES[status] || STATUS_STYLES.draft
            const Icon = styles.icon || Clock
            return (
              <button
                key={q}
                onClick={() => report && setSelectedReport(report)}
                className={`rounded-lg border p-2 text-center transition-colors hover:shadow-sm ${report ? "cursor-pointer" : "cursor-default"} ${status === "not_started" ? "bg-zinc-50 border-dashed border-zinc-300" : ""}`}
              >
                <span className="text-[10px] text-zinc-400 block">{q}</span>
                {report ? (
                  <Badge className={`text-[10px] mt-1 ${STATUS_STYLES[status]?.bg || "bg-zinc-100"}`}>
                    {status}
                  </Badge>
                ) : (
                  <span className="text-[10px] text-zinc-300 block mt-1">—</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Reports List */}
      <div className="bg-white rounded-lg border p-4">
        <h2 className="font-semibold text-sm mb-3">All Reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="text-sm text-zinc-400 text-center py-8">No reports yet. Click "Generate Report" to create your first PLI compliance report.</p>
        ) : (
          <div className="space-y-2">
            {reports.map(r => (
              <div key={r.id} className="flex items-center justify-between py-3 px-3 border rounded-lg hover:bg-zinc-50 cursor-pointer" onClick={() => { setSelectedReport(r); setShowPreview(true) }}>
                <div className="flex items-center gap-3">
                  <FileText size={20} className="text-zinc-400" />
                  <div>
                    <span className="text-sm font-medium">{r.reporting_quarter}</span>
                    <span className="text-xs text-zinc-400 ml-2">{PLI_SCHEMES.find(s => s.id === r.pli_scheme)?.label || r.pli_scheme}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {r.production_value_inr && (
                    <span className="font-mono text-xs text-zinc-500">
                      INR {(r.production_value_inr / 100000).toFixed(1)}L
                    </span>
                  )}
                  <Badge className={STATUS_STYLES[r.status]?.bg || "bg-zinc-100"}>{r.status}</Badge>
                  {r.status === "draft" && (
                    <Button size="sm" variant="outline" className="text-xs h-7" onClick={(e) => { e.stopPropagation(); updateStatus(r.id, "submitted") }}>
                      Submit
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Report Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Generate PLI Report</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">PLI Scheme</Label>
                <Select value={form.pli_scheme} onValueChange={v => v && setForm(p => ({ ...p, pli_scheme: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PLI_SCHEMES.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Quarter</Label>
                <Select value={form.reporting_quarter} onValueChange={v => v && setForm(p => ({ ...p, reporting_quarter: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {QUARTERS.map(q => <SelectItem key={q} value={q}>{q}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <p className="text-xs text-amber-600 bg-amber-50 rounded-lg p-2">
              Values below are auto-populated from your production data. Edit as needed.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Production Volume (tonnes)</Label>
                <Input value={form.production_volume_tonnes} onChange={e => setForm(p => ({ ...p, production_volume_tonnes: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Production Value (INR)</Label>
                <Input value={form.production_value_inr} onChange={e => setForm(p => ({ ...p, production_value_inr: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Domestic Value Addition %</Label>
                <Input value={form.domestic_value_addition_pct} onChange={e => setForm(p => ({ ...p, domestic_value_addition_pct: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Capacity Utilization %</Label>
                <Input value={form.capacity_utilization_pct} onChange={e => setForm(p => ({ ...p, capacity_utilization_pct: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Employment Count</Label>
                <Input value={form.employment_count} onChange={e => setForm(p => ({ ...p, employment_count: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Incremental Investment (INR)</Label>
                <Input value={form.incremental_investment_inr} onChange={e => setForm(p => ({ ...p, incremental_investment_inr: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Export Volume (tonnes)</Label>
                <Input value={form.export_volume_tonnes} onChange={e => setForm(p => ({ ...p, export_volume_tonnes: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Export Value (INR)</Label>
                <Input value={form.export_value_inr} onChange={e => setForm(p => ({ ...p, export_value_inr: e.target.value }))} />
              </div>
            </div>

            <div>
              <Label className="text-xs">Quality Certifications (comma-separated)</Label>
              <Input value={form.quality_certifications} onChange={e => setForm(p => ({ ...p, quality_certifications: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} rows={2} />
            </div>

            <Button onClick={createReport} disabled={submitting} className="w-full bg-amber-500 hover:bg-amber-600">
              {submitting ? "Saving..." : "Save Report"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Report Preview Dialog */}
      <Dialog open={showPreview && !!selectedReport} onOpenChange={() => { setShowPreview(false); setSelectedReport(null) }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>PLI Compliance Report — {selectedReport?.reporting_quarter}</DialogTitle>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4" id="pli-report-content">
              <div className="border-b pb-3">
                <h3 className="font-bold text-lg">Production Linked Incentive Scheme</h3>
                <p className="text-sm text-zinc-500">
                  Scheme: {PLI_SCHEMES.find(s => s.id === selectedReport.pli_scheme)?.label} | Quarter: {selectedReport.reporting_quarter}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="border rounded-lg p-3">
                  <span className="text-xs text-zinc-400">Production Volume</span>
                  <p className="font-mono text-lg font-bold">{selectedReport.production_volume_tonnes ?? "—"} tonnes</p>
                </div>
                <div className="border rounded-lg p-3">
                  <span className="text-xs text-zinc-400">Production Value</span>
                  <p className="font-mono text-lg font-bold">INR {selectedReport.production_value_inr ? (selectedReport.production_value_inr / 100000).toFixed(2) + "L" : "—"}</p>
                </div>
                <div className="border rounded-lg p-3">
                  <span className="text-xs text-zinc-400">Domestic Value Addition</span>
                  <p className="font-mono text-lg font-bold">{selectedReport.domestic_value_addition_pct ?? "—"}%</p>
                </div>
                <div className="border rounded-lg p-3">
                  <span className="text-xs text-zinc-400">Capacity Utilization</span>
                  <p className="font-mono text-lg font-bold">{selectedReport.capacity_utilization_pct ?? "—"}%</p>
                </div>
                <div className="border rounded-lg p-3">
                  <span className="text-xs text-zinc-400">Employment</span>
                  <p className="font-mono text-lg font-bold">{selectedReport.employment_count ?? "—"} workers</p>
                </div>
                <div className="border rounded-lg p-3">
                  <span className="text-xs text-zinc-400">Incremental Investment</span>
                  <p className="font-mono text-lg font-bold">INR {selectedReport.incremental_investment_inr ? (selectedReport.incremental_investment_inr / 100000).toFixed(2) + "L" : "—"}</p>
                </div>
              </div>

              {selectedReport.quality_certifications && selectedReport.quality_certifications.length > 0 && (
                <div>
                  <span className="text-xs text-zinc-400">Quality Certifications</span>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    {selectedReport.quality_certifications.map((cert, i) => (
                      <Badge key={i} variant="outline" className="text-xs">{cert}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {(selectedReport.export_volume_tonnes || selectedReport.export_value_inr) && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="border rounded-lg p-3">
                    <span className="text-xs text-zinc-400">Export Volume</span>
                    <p className="font-mono font-bold">{selectedReport.export_volume_tonnes ?? "—"} tonnes</p>
                  </div>
                  <div className="border rounded-lg p-3">
                    <span className="text-xs text-zinc-400">Export Value</span>
                    <p className="font-mono font-bold">INR {selectedReport.export_value_inr ? (selectedReport.export_value_inr / 100000).toFixed(2) + "L" : "—"}</p>
                  </div>
                </div>
              )}

              {selectedReport.notes && (
                <div className="border-t pt-3">
                  <span className="text-xs text-zinc-400">Notes</span>
                  <p className="text-sm mt-1">{selectedReport.notes}</p>
                </div>
              )}

              <div className="flex gap-2 pt-2 border-t">
                <Button variant="outline" className="flex-1" onClick={() => window.print()}>
                  <DownloadSimple size={16} className="mr-1" /> Print / Save PDF
                </Button>
                {selectedReport.status === "draft" && (
                  <Button className="flex-1 bg-blue-600 hover:bg-blue-700" onClick={() => { updateStatus(selectedReport.id, "submitted"); setShowPreview(false); setSelectedReport(null) }}>
                    Mark as Submitted
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

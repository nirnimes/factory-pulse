"use client"

import { useEffect, useState, useMemo } from "react"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, Line, ComposedChart, Area, AreaChart,
} from "recharts"
import { Clock } from "@phosphor-icons/react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { fetchDowntimeEvents, fetchMachines } from "@/lib/supabase/queries"
import type { DowntimeEvent, Machine } from "@/lib/types"

const CATEGORY_COLORS: Record<string, string> = {
  breakdown: "#ef4444",
  setup_changeover: "#3b82f6",
  material_shortage: "#f59e0b",
  planned_maintenance: "#a1a1aa",
  tool_change: "#8b5cf6",
  quality_issue: "#ec4899",
  operator_unavailable: "#6366f1",
  power_outage: "#14b8a6",
  other: "#78716c",
  waiting_for_approval: "#d97706",
}

const CATEGORY_LABELS: Record<string, string> = {
  breakdown: "Breakdown",
  setup_changeover: "Setup/Changeover",
  material_shortage: "Material Shortage",
  planned_maintenance: "Planned Maintenance",
  tool_change: "Tool Change",
  quality_issue: "Quality Issue",
  operator_unavailable: "Operator Unavailable",
  power_outage: "Power Outage",
  other: "Other",
  waiting_for_approval: "Waiting for Approval",
}

export default function DowntimePage() {
  const [events, setEvents] = useState<(DowntimeEvent & { machines?: { name: string; machine_code: string } })[]>([])
  const [machines, setMachines] = useState<Machine[]>([])
  const [filterMachine, setFilterMachine] = useState("all")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([fetchDowntimeEvents(7), fetchMachines()]).then(([e, m]) => {
      setEvents(e as typeof events)
      setMachines(m)
      setLoading(false)
    })
  }, [])

  const filtered = useMemo(() => {
    if (filterMachine === "all") return events
    return events.filter(e => e.machine_id === filterMachine)
  }, [events, filterMachine])

  // Pareto data: categories sorted by total hours
  const paretoData = useMemo(() => {
    const catTotals = new Map<string, number>()
    for (const e of filtered) {
      const dur = e.duration_minutes || (e.ended_at ? (new Date(e.ended_at).getTime() - new Date(e.started_at).getTime()) / 60000 : 30)
      catTotals.set(e.category, (catTotals.get(e.category) || 0) + dur)
    }
    const sorted = Array.from(catTotals.entries())
      .map(([cat, mins]) => ({ category: CATEGORY_LABELS[cat] || cat, minutes: Math.round(mins), hours: +(mins / 60).toFixed(1), fill: CATEGORY_COLORS[cat] || "#78716c" }))
      .sort((a, b) => b.minutes - a.minutes)

    const total = sorted.reduce((s, d) => s + d.minutes, 0)
    let cumPct = 0
    return sorted.map(d => {
      cumPct += (d.minutes / total) * 100
      return { ...d, cumPct: Math.round(cumPct), pct: Math.round((d.minutes / total) * 100) }
    })
  }, [filtered])

  // Timeline data: events per machine per day
  const timelineData = useMemo(() => {
    const days = new Set<string>()
    for (const e of filtered) {
      days.add(e.started_at.slice(0, 10))
    }
    return Array.from(days).sort().map(day => {
      const dayEvents = filtered.filter(e => e.started_at.slice(0, 10) === day)
      const result: Record<string, number | string> = { day: new Date(day).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) }
      for (const cat of Object.keys(CATEGORY_LABELS)) {
        result[cat] = Math.round(dayEvents.filter(e => e.category === cat).reduce((s, e) => {
          const dur = e.duration_minutes || (e.ended_at ? (new Date(e.ended_at).getTime() - new Date(e.started_at).getTime()) / 60000 : 30)
          return s + dur
        }, 0))
      }
      return result
    })
  }, [filtered])

  const totalDowntimeHours = +(filtered.reduce((s, e) => {
    const dur = e.duration_minutes || (e.ended_at ? (new Date(e.ended_at).getTime() - new Date(e.started_at).getTime()) / 60000 : 30)
    return s + dur
  }, 0) / 60).toFixed(1)

  if (loading) return <div className="p-6"><div className="animate-pulse space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-48 bg-zinc-200 rounded-lg" />)}</div></div>

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Clock size={28} weight="bold" className="text-amber-500" />
          <h1 className="text-2xl font-bold">Downtime Analysis</h1>
          <Badge variant="outline" className="font-mono text-xs">{totalDowntimeHours}h total</Badge>
        </div>
        <Select value={filterMachine} onValueChange={(v) => v && setFilterMachine(v)}>
          <SelectTrigger className="w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Machines</SelectItem>
            {machines.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Pareto Chart */}
      <div className="bg-white rounded-lg border p-4">
        <h2 className="font-semibold text-sm mb-4">Downtime Pareto — Top Causes</h2>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={paretoData} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis type="number" tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="category" tick={{ fontSize: 11 }} width={120} />
              <Tooltip formatter={(v, name) => [name === "hours" ? `${v}h` : `${v}%`, name === "hours" ? "Duration" : "Cumulative"]} />
              <Bar dataKey="hours" name="hours" radius={[0, 4, 4, 0]}>
                {paretoData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Daily Trend */}
      <div className="bg-white rounded-lg border p-4">
        <h2 className="font-semibold text-sm mb-4">Daily Downtime Trend (minutes)</h2>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="day" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip contentStyle={{ fontSize: 11 }} />
              {Object.entries(CATEGORY_COLORS).slice(0, 5).map(([cat, color]) => (
                <Area key={cat} type="monotone" dataKey={cat} stackId="1" fill={color} stroke={color} fillOpacity={0.7} name={CATEGORY_LABELS[cat]} />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Events Table */}
      <div className="bg-white rounded-lg border p-4">
        <h2 className="font-semibold text-sm mb-3">Recent Events ({filtered.length})</h2>
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {filtered.slice(0, 30).map(event => {
            const dur = event.duration_minutes || (event.ended_at ? Math.round((new Date(event.ended_at).getTime() - new Date(event.started_at).getTime()) / 60000) : null)
            return (
              <div key={event.id} className="flex items-center gap-3 py-2 border-b border-zinc-50 last:border-0">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: CATEGORY_COLORS[event.category] }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{(event as any).machines?.machine_code || "—"}</span>
                    <span className="text-xs text-zinc-400">{CATEGORY_LABELS[event.category]}</span>
                  </div>
                  {event.description && <p className="text-xs text-zinc-500 truncate">{event.description}</p>}
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="font-mono text-xs">{dur ? `${dur}m` : "ongoing"}</span>
                  <p className="text-[10px] text-zinc-400">
                    {new Date(event.started_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                {!event.ended_at && <Badge variant="destructive" className="text-[10px] h-5">Active</Badge>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

"use client"

import { useEffect, useState, useMemo } from "react"
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
  RadialBarChart, RadialBar, PolarAngleAxis,
  ReferenceLine,
} from "recharts"
import { ChartLineUp } from "@phosphor-icons/react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { fetchOEESnapshots, fetchMachines } from "@/lib/supabase/queries"
import { formatOEE, oeeBgColor, oeeColor } from "@/lib/constants"
import type { Machine, OEESnapshot } from "@/lib/types"

function BigGauge({ value, label, subtitle }: { value: number; label: string; subtitle: string }) {
  const pct = Math.round(value * 100)
  const color = oeeBgColor(value)
  return (
    <div className="flex flex-col items-center bg-white rounded-lg border p-4">
      <div className="relative w-[120px] h-[120px]">
        <RadialBarChart
          width={120} height={120} cx={60} cy={60}
          innerRadius={40} outerRadius={56} barSize={14}
          data={[{ value: pct }]} startAngle={90} endAngle={-270}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar background={{ fill: "#e4e4e7" }} dataKey="value" cornerRadius={8} fill={color} />
        </RadialBarChart>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-xl font-bold" style={{ color }}>
          {formatOEE(value)}
        </span>
      </div>
      <span className="font-semibold text-sm mt-2">{label}</span>
      <span className="text-xs text-zinc-400">{subtitle}</span>
    </div>
  )
}

export default function OEEPage() {
  const [machines, setMachines] = useState<Machine[]>([])
  const [snapshots, setSnapshots] = useState<OEESnapshot[]>([])
  const [selectedMachine, setSelectedMachine] = useState<string>("all")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [m, s] = await Promise.all([fetchMachines(), fetchOEESnapshots(undefined, 7)])
      setMachines(m)
      setSnapshots(s)
      setLoading(false)
    }
    load()
  }, [])

  // Filter snapshots for selected machine
  const filtered = useMemo(() => {
    if (selectedMachine === "all") return snapshots
    return snapshots.filter(s => s.machine_id === selectedMachine)
  }, [snapshots, selectedMachine])

  // Compute aggregate OEE components
  const avgAvailability = filtered.length > 0 ? filtered.reduce((s, x) => s + x.availability, 0) / filtered.length : 0
  const avgPerformance = filtered.length > 0 ? filtered.reduce((s, x) => s + x.performance, 0) / filtered.length : 0
  const avgQuality = filtered.length > 0 ? filtered.reduce((s, x) => s + x.quality, 0) / filtered.length : 0
  const avgOEE = avgAvailability * avgPerformance * avgQuality

  // Hourly trend data
  const hourlyTrend = useMemo(() => {
    const hourMap = new Map<string, { avail: number[]; perf: number[]; qual: number[] }>()
    for (const snap of filtered) {
      const key = snap.snapshot_time.slice(0, 13) // YYYY-MM-DDTHH
      if (!hourMap.has(key)) hourMap.set(key, { avail: [], perf: [], qual: [] })
      const entry = hourMap.get(key)!
      entry.avail.push(snap.availability)
      entry.perf.push(snap.performance)
      entry.qual.push(snap.quality)
    }
    return Array.from(hourMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-48) // Last 48 hours
      .map(([key, vals]) => ({
        time: new Date(key + ":00:00").toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
        hour: new Date(key + ":00:00").getHours(),
        availability: +(vals.avail.reduce((a, b) => a + b, 0) / vals.avail.length * 100).toFixed(1),
        performance: +(vals.perf.reduce((a, b) => a + b, 0) / vals.perf.length * 100).toFixed(1),
        quality: +(vals.qual.reduce((a, b) => a + b, 0) / vals.qual.length * 100).toFixed(1),
      }))
  }, [filtered])

  // Machine ranking
  const machineRanking = useMemo(() => {
    const machineOEE = new Map<string, number[]>()
    for (const snap of snapshots) {
      if (!machineOEE.has(snap.machine_id)) machineOEE.set(snap.machine_id, [])
      machineOEE.get(snap.machine_id)!.push(snap.oee)
    }
    return machines.map(m => {
      const oees = machineOEE.get(m.id) || []
      const avg = oees.length > 0 ? oees.reduce((a, b) => a + b, 0) / oees.length : 0
      return { name: m.name, code: m.machine_code, oee: avg, id: m.id }
    }).sort((a, b) => b.oee - a.oee)
  }, [machines, snapshots])

  // OEE Loss Waterfall
  const waterfall = useMemo(() => {
    const planned = 480 // 8 hours in minutes
    const plannedStops = 30
    const availableTime = planned - plannedStops
    const downtimeLoss = Math.round(availableTime * (1 - avgAvailability))
    const runTime = availableTime - downtimeLoss
    const speedLoss = Math.round(runTime * (1 - avgPerformance))
    const netRunTime = runTime - speedLoss
    const qualityLoss = Math.round(netRunTime * (1 - avgQuality))
    const productive = netRunTime - qualityLoss

    return [
      { name: "Planned Time", value: planned, fill: "#3b82f6" },
      { name: "Planned Stops", value: -plannedStops, fill: "#a1a1aa" },
      { name: "Downtime Loss", value: -downtimeLoss, fill: "#ef4444" },
      { name: "Speed Loss", value: -speedLoss, fill: "#f59e0b" },
      { name: "Quality Loss", value: -qualityLoss, fill: "#8b5cf6" },
      { name: "Productive", value: productive, fill: "#10b981" },
    ]
  }, [avgAvailability, avgPerformance, avgQuality])

  if (loading) {
    return <div className="p-6"><div className="animate-pulse space-y-4">{[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-zinc-200 rounded-lg" />)}</div></div>
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ChartLineUp size={28} weight="bold" className="text-amber-500" />
          <h1 className="text-2xl font-bold">OEE Analytics</h1>
        </div>
        <Select value={selectedMachine} onValueChange={(v) => v && setSelectedMachine(v)}>
          <SelectTrigger className="w-[220px]">
            <SelectValue placeholder="Select machine" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Plant Average</SelectItem>
            {machines.map(m => (
              <SelectItem key={m.id} value={m.id}>{m.name} ({m.machine_code})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Big Gauges */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <BigGauge value={avgAvailability} label="Availability" subtitle="Run Time / Planned Time" />
        <BigGauge value={avgPerformance} label="Performance" subtitle="Ideal Cycle x Count / Run Time" />
        <BigGauge value={avgQuality} label="Quality" subtitle="Good Count / Total Count" />
        <BigGauge value={avgOEE} label="OEE" subtitle="A x P x Q" />
      </div>

      {/* Hourly Trend */}
      <div className="bg-white rounded-lg border p-4">
        <h2 className="font-semibold text-sm mb-4">Hourly OEE Trend (Last 48h)</h2>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={hourlyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="time" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              {/* Shift boundary indicators */}
              {hourlyTrend.filter(d => d.hour === 6 || d.hour === 14 || d.hour === 22).map((d, i) => (
                <ReferenceLine key={i} x={d.time} stroke="#d4d4d8" strokeDasharray="4 4" />
              ))}
              <Area type="monotone" dataKey="availability" stackId="1" stroke="#3b82f6" fill="#bfdbfe" name="Availability" />
              <Area type="monotone" dataKey="performance" stackId="2" stroke="#f59e0b" fill="#fde68a" name="Performance" />
              <Area type="monotone" dataKey="quality" stackId="3" stroke="#10b981" fill="#a7f3d0" name="Quality" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Machine Ranking */}
        <div className="bg-white rounded-lg border p-4">
          <h2 className="font-semibold text-sm mb-4">Machine Ranking by OEE</h2>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={machineRanking} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis type="number" domain={[0, 1]} tickFormatter={v => `${(v * 100).toFixed(0)}%`} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="code" tick={{ fontSize: 11 }} width={70} />
                <Tooltip formatter={(v) => formatOEE(Number(v))} />
                <Bar dataKey="oee" radius={[0, 4, 4, 0]} cursor="pointer" onClick={(d) => d.id && setSelectedMachine(d.id as string)}>
                  {machineRanking.map((entry, i) => (
                    <Cell key={i} fill={oeeBgColor(entry.oee)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* OEE Loss Waterfall */}
        <div className="bg-white rounded-lg border p-4">
          <h2 className="font-semibold text-sm mb-4">OEE Loss Waterfall (per shift)</h2>
          <div className="space-y-3">
            {waterfall.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs text-zinc-600 w-28 text-right">{item.name}</span>
                <div className="flex-1 h-6 rounded bg-zinc-100 relative overflow-hidden">
                  <div
                    className="h-full rounded transition-all"
                    style={{
                      width: `${Math.abs(item.value) / 480 * 100}%`,
                      backgroundColor: item.fill,
                    }}
                  />
                </div>
                <span className="font-mono text-xs tabular-nums w-16 text-right">
                  {item.value > 0 ? "" : "−"}{Math.abs(item.value)} min
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t text-center">
            <span className="text-xs text-zinc-400">Effective OEE: </span>
            <span className={`font-mono font-bold ${oeeColor(avgOEE)}`}>{formatOEE(avgOEE)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

"use client"

import { useEffect, useState } from "react"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Badge } from "@/components/ui/badge"
import { Bell } from "@phosphor-icons/react"
import { Separator } from "@/components/ui/separator"

function getCurrentShift(): string {
  const hour = new Date().getHours()
  if (hour >= 6 && hour < 14) return "Morning"
  if (hour >= 14 && hour < 22) return "Afternoon"
  return "Night"
}

export function TopBar() {
  const [time, setTime] = useState<string>("")
  const [shift, setShift] = useState<string>("")

  useEffect(() => {
    function update() {
      setTime(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }))
      setShift(getCurrentShift())
    }
    update()
    const interval = setInterval(update, 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <header className="flex h-14 items-center gap-3 border-b border-border bg-white px-4">
      <SidebarTrigger />
      <Separator orientation="vertical" className="h-6" />
      <span className="font-medium text-sm text-zinc-700">Demo Plant — Manesar</span>
      <div className="ml-auto flex items-center gap-3">
        <Badge variant="outline" className="font-mono text-xs">
          {shift} Shift
        </Badge>
        <span className="font-mono text-xs text-zinc-500">{time}</span>
        <button className="relative p-1.5 rounded-md hover:bg-zinc-100 transition-colors">
          <Bell size={20} className="text-zinc-600" />
        </button>
      </div>
    </header>
  )
}

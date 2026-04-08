"use client"

import { useEffect, useRef } from "react"

export function useSimulator(intervalMs = 30000) {
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    async function simulate() {
      try {
        await fetch("/api/simulate", { method: "POST" })
      } catch {
        // Silently ignore simulation errors
      }
    }

    // Initial simulation after short delay
    const timeout = setTimeout(simulate, 2000)

    // Then every intervalMs
    timerRef.current = setInterval(simulate, intervalMs)

    return () => {
      clearTimeout(timeout)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [intervalMs])
}

"use client"

import { useEffect } from "react"
import { supabase } from "@/lib/supabase/client"

type RealtimeCallback = () => void

export function useRealtimeSubscription(
  tables: string[],
  callback: RealtimeCallback
) {
  useEffect(() => {
    const channel = supabase
      .channel("factory-realtime")

    for (const table of tables) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => callback()
      )
    }

    channel.subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

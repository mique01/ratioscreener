"use client"

import { useState, useEffect, useCallback } from "react"
import { SavedRatio, Trade } from "./types"
import { INITIAL_SAVED_RATIOS } from "./mock-data"

const STORAGE_KEY = "ratio-screener-v1"

function loadFromStorage(): SavedRatio[] {
  if (typeof window === "undefined") return INITIAL_SAVED_RATIOS
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_SAVED_RATIOS
    return JSON.parse(raw)
  } catch {
    return INITIAL_SAVED_RATIOS
  }
}

function saveToStorage(ratios: SavedRatio[]) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ratios))
  } catch {
    // ignore
  }
}

export function useRatioStore() {
  const [ratios, setRatios] = useState<SavedRatio[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setRatios(loadFromStorage())
    setLoaded(true)
  }, [])

  const saveRatio = useCallback((ratio: SavedRatio) => {
    setRatios((prev) => {
      const exists = prev.find((r) => r.id === ratio.id)
      const updated = exists
        ? prev.map((r) => (r.id === ratio.id ? { ...ratio, trades: r.trades } : r))
        : [...prev, ratio]
      saveToStorage(updated)
      return updated
    })
  }, [])

  const removeRatio = useCallback((id: string) => {
    setRatios((prev) => {
      const updated = prev.filter((r) => r.id !== id)
      saveToStorage(updated)
      return updated
    })
  }, [])

  const addTrade = useCallback((ratioId: string, trade: Trade) => {
    setRatios((prev) => {
      const updated = prev.map((r) => {
        if (r.id !== ratioId) return r
        return { ...r, trades: [...r.trades, trade] }
      })
      saveToStorage(updated)
      return updated
    })
  }, [])

  const closeTrade = useCallback(
    (ratioId: string, tradeId: string, closeRatio: number) => {
      setRatios((prev) => {
        const updated = prev.map((r) => {
          if (r.id !== ratioId) return r
          return {
            ...r,
            trades: r.trades.map((t) =>
              t.id === tradeId
                ? {
                    ...t,
                    status: "closed" as const,
                    closeDate: new Date().toISOString().split("T")[0],
                    closeRatio,
                  }
                : t
            ),
          }
        })
        saveToStorage(updated)
        return updated
      })
    },
    []
  )

  return { ratios, loaded, saveRatio, removeRatio, addTrade, closeTrade }
}

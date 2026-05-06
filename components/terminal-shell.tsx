"use client"

import { useState } from "react"
import { SavedRatio, Trade } from "@/lib/types"
import { useRatioStore } from "@/lib/ratio-store"
import TabCompare from "./tab-compare"
import TabScreener from "./tab-screener"
import RatioDetail from "./ratio-detail"
import { Activity, LayoutGrid, Radio } from "lucide-react"

type Tab = "compare" | "screener"
type View = "tabs" | "detail"

export default function TerminalShell() {
  const { ratios, loaded, saveRatio, removeRatio, addTrade, closeTrade } =
    useRatioStore()
  const [activeTab, setActiveTab] = useState<Tab>("compare")
  const [view, setView] = useState<View>("tabs")
  const [detailRatio, setDetailRatio] = useState<SavedRatio | null>(null)

  function handleViewDetail(ratio: SavedRatio) {
    setDetailRatio(ratio)
    setView("detail")
  }

  function handleBack() {
    setView("tabs")
    setDetailRatio(null)
  }

  function handleAddTrade(ratioId: string, trade: Trade) {
    addTrade(ratioId, trade)
    // Update detail view if open
    if (detailRatio?.id === ratioId) {
      setDetailRatio((prev) =>
        prev ? { ...prev, trades: [...prev.trades, trade] } : prev
      )
    }
  }

  function handleCloseTrade(
    ratioId: string,
    tradeId: string,
    closeRatio: number
  ) {
    closeTrade(ratioId, tradeId, closeRatio)
    if (detailRatio?.id === ratioId) {
      setDetailRatio((prev) =>
        prev
          ? {
              ...prev,
              trades: prev.trades.map((t) =>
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
          : prev
      )
    }
  }

  // Sync detailRatio with store updates
  const liveDetailRatio =
    view === "detail" && detailRatio
      ? ratios.find((r) => r.id === detailRatio.id) ?? detailRatio
      : null

  if (!loaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3 text-muted-foreground text-xs">
          <div className="w-1.5 h-1.5 bg-[#00c853] rounded-full animate-pulse" />
          Iniciando terminal...
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-border bg-surface sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-2.5">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-[#00c853] flex items-center justify-center">
                <Activity size={11} className="text-black" />
              </div>
              <span className="text-xs font-bold text-foreground tracking-widest uppercase">
                Ratio Screener
              </span>
            </div>
            <span className="text-border text-xs">|</span>
            <span className="text-[10px] text-muted-foreground font-mono">v1.0</span>
          </div>

          {/* Status */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-[#00c853] rounded-full animate-pulse" />
              <span className="text-[10px] text-muted-foreground hidden sm:block">
                LIVE DATA
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground">
              {ratios.length} ratio{ratios.length !== 1 ? "s" : ""}
            </span>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Radio size={10} />
              <span className="hidden sm:block">Conectado a backend Python</span>
            </div>
          </div>
        </div>

        {/* Tabs — hide when in detail view */}
        {view === "tabs" && (
          <nav className="flex border-t border-border">
            {(
              [
                {
                  key: "compare",
                  label: "Comparar 2 Activos",
                  icon: <Activity size={11} />,
                },
                {
                  key: "screener",
                  label: `Lista & Screener (${ratios.length})`,
                  icon: <LayoutGrid size={11} />,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-5 py-2.5 text-[10px] uppercase tracking-widest font-medium border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? "border-[#3b82f6] text-foreground bg-surface-2"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-surface"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main content */}
      <main className="flex-1 px-4 py-5 max-w-[1600px] mx-auto w-full">
        {view === "detail" && liveDetailRatio ? (
          <RatioDetail
            ratio={liveDetailRatio}
            onBack={handleBack}
            onAddTrade={handleAddTrade}
            onCloseTrade={handleCloseTrade}
          />
        ) : activeTab === "compare" ? (
          <TabCompare
            onSaveRatio={saveRatio}
            savedRatioIds={ratios.map((r) => r.id)}
          />
        ) : (
          <TabScreener
            ratios={ratios}
            onSaveRatio={saveRatio}
            onRemoveRatio={removeRatio}
            onAddTrade={handleAddTrade}
            onViewDetail={handleViewDetail}
          />
        )}
      </main>

      {/* Status bar */}
      <footer className="border-t border-border bg-surface px-4 py-1.5">
        <div className="flex items-center justify-between text-[9px] text-muted-foreground font-mono max-w-[1600px] mx-auto">
          <span>
            {ratios.filter((r) => r.stats.zScore < -2).length} oportunidades LONG ·{" "}
            {ratios.filter((r) => r.stats.zScore > 2).length} SHORT ·{" "}
            {ratios.reduce((a, r) => a + r.trades.filter((t) => t.status === "open").length, 0)} operaciones abiertas
          </span>
          <span>Estructura lista para API Python · yfinance</span>
        </div>
      </footer>
    </div>
  )
}

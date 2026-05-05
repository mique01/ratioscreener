"use client"

import { useState } from "react"
import {
  generateRatioHistory,
  computeStats,
  generateRatioForPair,
} from "@/lib/mock-data"
import { RatioDataPoint, RatioStats, SavedRatio, Trade } from "@/lib/types"
import RatioChart from "./ratio-chart"
import { ZScoreBadge } from "./zscore-badge"
import AddOperationModal from "./add-operation-modal"
import OperationsTable from "./operations-table"
import TerminalStats from "./terminal-stats"
import { TrendingUp, Save, Plus, Activity } from "lucide-react"

interface TabCompareProps {
  onSaveRatio: (ratio: SavedRatio) => void
  savedRatioIds: string[]
}


export default function TabCompare({ onSaveRatio, savedRatioIds }: TabCompareProps) {
  const [assetA, setAssetA] = useState("KO")
  const [assetB, setAssetB] = useState("PEP")
  // Default "desde" to 1 year ago
  const defaultFrom = (() => {
    const d = new Date()
    d.setFullYear(d.getFullYear() - 1)
    return d.toISOString().split("T")[0]
  })()
  const [fromDate, setFromDate] = useState(defaultFrom)
  const [history, setHistory] = useState<RatioDataPoint[] | null>(null)
  const [stats, setStats] = useState<RatioStats | null>(null)
  const [trades, setTrades] = useState<Trade[]>([])
  const [showModal, setShowModal] = useState(false)
  const [computed, setComputed] = useState(false)

  function handleCalculate() {
    if (!assetA.trim() || !assetB.trim()) return
    const seed =
      (assetA.charCodeAt(0) * 13 + assetB.charCodeAt(0) * 7) % 100
    // Generate 5 years of data so any "desde" date has data
    const fullHistory = generateRatioHistory(
      0.5 + (seed % 20) * 0.25,
      5 * 252,
      seed
    )
    // Filter to fromDate if set
    const h = fromDate
      ? fullHistory.filter((d) => d.date >= fromDate)
      : fullHistory
    const filtered = h.length >= 10 ? h : fullHistory.slice(-252)
    const s = computeStats(filtered)
    setHistory(filtered)
    setStats(s)
    setComputed(true)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleCalculate()
  }

  function handleSave() {
    if (!history || !stats) return
    const id = `${assetA.toLowerCase()}-${assetB.toLowerCase()}`
    const ratio = generateRatioForPair(assetA.toUpperCase(), assetB.toUpperCase(), 99)
    ratio.id = id
    ratio.history = history
    ratio.stats = stats
    ratio.trades = trades
    onSaveRatio(ratio)
  }

  function handleAddTrade(_ratioId: string, trade: Trade) {
    setTrades((prev) => [...prev, trade])
  }

  function handleCloseTrade(tradeId: string, closeRatio: number) {
    setTrades((prev) =>
      prev.map((t) =>
        t.id === tradeId
          ? {
              ...t,
              status: "closed" as const,
              closeDate: new Date().toISOString().split("T")[0],
              closeRatio,
            }
          : t
      )
    )
  }

  const ratioId = `${assetA.toLowerCase()}-${assetB.toLowerCase()}`
  const alreadySaved = savedRatioIds.includes(ratioId)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2 text-[10px] text-[#6b7280] uppercase tracking-widest">
        <Activity size={12} />
        <span>Análisis de Par</span>
      </div>

      {/* Inputs */}
      <div className="bg-[#111111] border border-[#1a1a1a] p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1.5">
              Activo A
            </label>
            <input
              type="text"
              value={assetA}
              onChange={(e) => setAssetA(e.target.value.toUpperCase())}
              onKeyDown={handleKeyDown}
              placeholder="KO"
              className="w-24 bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-sm px-3 py-2 font-mono uppercase focus:outline-none focus:border-[#3b82f6] placeholder:text-[#3a3a3a]"
            />
          </div>
          <div className="text-[#2a2a2a] text-xl pb-2 select-none">/</div>
          <div>
            <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1.5">
              Activo B
            </label>
            <input
              type="text"
              value={assetB}
              onChange={(e) => setAssetB(e.target.value.toUpperCase())}
              onKeyDown={handleKeyDown}
              placeholder="PEP"
              className="w-24 bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-sm px-3 py-2 font-mono uppercase focus:outline-none focus:border-[#3b82f6] placeholder:text-[#3a3a3a]"
            />
          </div>
          {/* Divider */}
          <div className="text-[#2a2a2a] text-sm pb-2 select-none hidden sm:block">·</div>
          <div>
            <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-1.5">
              Desde
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              onKeyDown={handleKeyDown}
              className="bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-sm px-3 py-2 font-mono focus:outline-none focus:border-[#3b82f6] [color-scheme:dark]"
            />
          </div>
          <button
            onClick={handleCalculate}
            className="px-5 py-2 bg-[#3b82f6] text-white text-xs font-semibold hover:bg-blue-500 transition-colors uppercase tracking-wider"
          >
            Calcular
          </button>
        </div>
      </div>

      {/* Results */}
      {computed && stats && history && (
        <>
          {/* Z-Score badge row */}
          <div className="flex items-center gap-4">
            <ZScoreBadge zScore={stats.zScore} size="lg" showLabel={false} />
            <span className="text-xs text-[#6b7280] font-mono">Z = {stats.zScore}</span>
          </div>

          {/* Chart */}
          <div className="bg-[#111111] border border-[#1a1a1a] p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="text-xs text-[#e2e2e2] font-semibold font-mono">
                  {assetA}/{assetB}
                </span>
                {fromDate && (
                  <span className="text-[10px] text-[#6b7280] ml-2 font-mono">
                    desde {fromDate}
                  </span>
                )}
                <span className="text-[10px] text-[#3a3a3a] ml-2 font-mono">
                  ({history?.length ?? 0}d)
                </span>
              </div>
              <div className="flex items-center gap-4 text-[10px] text-[#6b7280] font-mono">
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-[#818cf8] inline-block" />
                  Ratio
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-[#ef4444] inline-block opacity-70" style={{backgroundImage:"repeating-linear-gradient(90deg,#ef4444 0 6px,transparent 6px 9px)"}} />
                  Mediana
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#22c55e] inline-block" />
                  +1σ
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#a855f7] inline-block" />
                  -1σ
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#f97316] inline-block" />
                  +2σ
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#06b6d4] inline-block" />
                  -2σ
                </span>
              </div>
            </div>
            <RatioChart history={history} stats={stats} height={300} />
          </div>

          {/* Terminal stats panel */}
          <TerminalStats stats={stats} assetA={assetA} assetB={assetB} />

          {/* Action buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border transition-colors ${
                alreadySaved
                  ? "border-[#2a2a2a] text-[#6b7280] cursor-default"
                  : "border-[#00c853] text-[#00c853] hover:bg-green-dim"
              }`}
              disabled={alreadySaved}
            >
              <Save size={12} />
              {alreadySaved ? "Guardado en Screener" : "Guardar ratio"}
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-[#3b82f6] text-[#3b82f6] hover:bg-blue-dim transition-colors"
            >
              <Plus size={12} />
              Añadir operación
            </button>
          </div>

          {/* Operations */}
          {trades.length > 0 && (
            <div className="bg-[#111111] border border-[#1a1a1a] p-4">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp size={12} className="text-[#6b7280]" />
                <h3 className="text-[10px] text-[#6b7280] uppercase tracking-wider">
                  Operaciones
                </h3>
              </div>
              <OperationsTable
                trades={trades}
                currentRatio={stats.current}
                onCloseTrade={(tradeId, closeRatio) =>
                  handleCloseTrade(tradeId, closeRatio)
                }
              />
            </div>
          )}
        </>
      )}

      {/* Empty state */}
      {!computed && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 border border-[#1a1a1a] flex items-center justify-center mb-4 text-[#2a2a2a]">
            <Activity size={24} />
          </div>
          <p className="text-xs text-[#6b7280]">
            Ingresa dos activos y presiona{" "}
            <kbd className="border border-[#2a2a2a] px-1.5 py-0.5 text-[10px] bg-[#111111]">
              Calcular
            </kbd>
          </p>
          <p className="text-[10px] text-[#3a3a3a] mt-1">
            Ej: KO / PEP · AAPL / MSFT · JPM / BAC
          </p>
        </div>
      )}

      {/* Modal */}
      {showModal && stats && (
        <AddOperationModal
          ratioId={ratioId}
          assetA={assetA}
          assetB={assetB}
          currentRatio={stats.current}
          onAdd={handleAddTrade}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  )
}

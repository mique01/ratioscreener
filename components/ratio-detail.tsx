"use client"

import { useState } from "react"
import { SavedRatio, Trade } from "@/lib/types"
import RatioChart from "./ratio-chart"
import { ZScoreBadge, ZScoreState } from "./zscore-badge"
import OperationsTable from "./operations-table"
import AddOperationModal from "./add-operation-modal"
import TerminalStats from "./terminal-stats"
import {
  ArrowLeft,
  Plus,
  TrendingUp,
} from "lucide-react"

interface RatioDetailProps {
  ratio: SavedRatio
  onBack: () => void
  onAddTrade: (ratioId: string, trade: Trade) => void
  onCloseTrade: (ratioId: string, tradeId: string, closeRatio: number) => void
}

export default function RatioDetail({
  ratio,
  onBack,
  onAddTrade,
  onCloseTrade,
}: RatioDetailProps) {
  const [showModal, setShowModal] = useState(false)
  const { stats, assetA, assetB, history, trades } = ratio

  const openTrades = trades.filter((t) => t.status === "open")
  const closedTrades = trades.filter((t) => t.status === "closed")

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-[10px] text-[#6b7280] hover:text-[#e2e2e2] transition-colors uppercase tracking-wider"
        >
          <ArrowLeft size={11} />
          Screener
        </button>
        <span className="text-[#2a2a2a]">/</span>
        <span className="text-[10px] text-[#e2e2e2] uppercase tracking-wider">
          {assetA}/{assetB}
        </span>
      </div>

      {/* Title bar */}
      <div className="bg-[#111111] border border-[#1a1a1a] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-4">
          <h1 className="text-xl font-bold text-[#e2e2e2] tracking-widest">
            {assetA}
            <span className="text-[#3a3a3a] mx-2">/</span>
            {assetB}
          </h1>
          <ZScoreState zScore={stats.zScore} />
        </div>
        <div className="flex items-center gap-3">
          <ZScoreBadge zScore={stats.zScore} size="lg" showLabel={false} />
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0a0a0a] border border-[#3b82f6] text-[#3b82f6] hover:bg-blue-dim transition-colors"
          >
            <Plus size={12} />
            Añadir Operación
          </button>
        </div>
      </div>

      {/* Z-Score summary */}
      <div className="flex items-center gap-4">
        <ZScoreBadge zScore={stats.zScore} size="lg" showLabel={false} />
        <span className="text-xs text-[#6b7280] font-mono">Z = {stats.zScore}</span>
      </div>

      {/* Big chart */}
      <div className="bg-[#111111] border border-[#1a1a1a] p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-xs text-[#e2e2e2] font-semibold font-mono">
                {assetA}/{assetB}
              </span>
              <span className="text-[10px] text-[#6b7280] ml-2">252d</span>
            </div>
            <div className="flex items-center gap-4 text-[10px] text-[#6b7280] font-mono">
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-[#818cf8] inline-block" />
                Ratio
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-[#ef4444] inline-block" />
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
        <RatioChart history={history} stats={stats} height={380} />
      </div>

      {/* Terminal stats panel */}
      <TerminalStats stats={stats} assetA={assetA} assetB={assetB} />

      {/* Operations */}
      <div className="bg-[#111111] border border-[#1a1a1a] p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp size={12} className="text-[#6b7280]" />
            <h3 className="text-[10px] text-[#6b7280] uppercase tracking-wider">
              Operaciones del Ratio
            </h3>
            {openTrades.length > 0 && (
              <span className="text-[9px] bg-green-dim text-green-text px-1.5 py-0.5">
                {openTrades.length} abiert{openTrades.length > 1 ? "as" : "a"}
              </span>
            )}
            {closedTrades.length > 0 && (
              <span className="text-[9px] bg-[#1a1a1a] text-[#6b7280] px-1.5 py-0.5">
                {closedTrades.length} cerrad{closedTrades.length > 1 ? "as" : "a"}
              </span>
            )}
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1 text-[10px] text-[#3b82f6] hover:text-blue-400 transition-colors"
          >
            <Plus size={10} />
            Nueva
          </button>
        </div>
        <OperationsTable
          trades={trades}
          currentRatio={stats.current}
          onCloseTrade={(tradeId, closeRatio) =>
            onCloseTrade(ratio.id, tradeId, closeRatio)
          }
        />
      </div>

      {showModal && (
        <AddOperationModal
          ratioId={ratio.id}
          assetA={assetA}
          assetB={assetB}
          currentRatio={stats.current}
          onAdd={onAddTrade}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  )
}

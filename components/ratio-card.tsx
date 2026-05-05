"use client"

import { SavedRatio } from "@/lib/types"
import { ZScoreBadge, ZScoreState } from "./zscore-badge"
import { Eye, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface RatioCardProps {
  ratio: SavedRatio
  onViewDetail: (ratio: SavedRatio) => void
  onAddOperation: (ratio: SavedRatio) => void
  onRemove: (id: string) => void
}

export default function RatioCard({
  ratio,
  onViewDetail,
  onAddOperation,
  onRemove,
}: RatioCardProps) {
  const { stats, assetA, assetB } = ratio
  const isBullish = stats.zScore < -2
  const isBearish = stats.zScore > 2
  const openTrades = ratio.trades.filter((t) => t.status === "open").length

  const borderColor = isBullish
    ? "border-l-green"
    : isBearish
    ? "border-l-red"
    : "border-l-border"

  return (
    <div
      className={cn(
        "bg-surface border border-border border-l-2 hover:border-border-bright transition-colors group",
        borderColor
      )}
    >
      {/* Card header */}
      <div className="px-4 pt-3 pb-2 flex items-start justify-between">
        <div>
          <h3 className="text-sm font-bold text-foreground tracking-wider">
            {assetA}
            <span className="text-muted-foreground mx-1">/</span>
            {assetB}
          </h3>
          <ZScoreState zScore={stats.zScore} />
        </div>
        <button
          onClick={() => onRemove(ratio.id)}
          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-text transition-all"
          title="Eliminar ratio"
        >
          <Trash2 size={11} />
        </button>
      </div>

      {/* Metrics grid */}
      <div className="px-4 pb-3 grid grid-cols-2 gap-x-4 gap-y-2">
        <div>
          <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Ratio</p>
          <p className="text-xs text-foreground font-semibold">{stats.current.toFixed(4)}</p>
        </div>
        <div>
          <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Z-Score</p>
          <ZScoreBadge zScore={stats.zScore} size="sm" />
        </div>
        <div>
          <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Mediana</p>
          <p className="text-xs text-foreground">{stats.median.toFixed(4)}</p>
        </div>
        <div>
          <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Desvío σ</p>
          <p className="text-xs text-foreground">{stats.stdDev.toFixed(4)}</p>
        </div>
      </div>

      {/* Distance to mean bar */}
      <div className="px-4 pb-3">
        <div className="flex items-center justify-between text-[9px] mb-1">
          <span className="text-muted-foreground">-2σ</span>
          <span className="text-foreground">
            {(((stats.current - stats.median) / stats.median) * 100).toFixed(2)}% de media
          </span>
          <span className="text-muted-foreground">+2σ</span>
        </div>
        <div className="relative h-1 bg-surface-2">
          {/* Band markers */}
          <div className="absolute top-0 bottom-0 left-[25%] w-px bg-[#f59e0b]/40" />
          <div className="absolute top-0 bottom-0 left-[75%] w-px bg-[#f59e0b]/40" />
          {/* Z indicator */}
          <div
            className={cn(
              "absolute top-[-2px] w-2 h-2 rounded-full border",
              isBullish
                ? "bg-green border-green"
                : isBearish
                ? "bg-red border-red"
                : "bg-muted-foreground border-muted-foreground"
            )}
            style={{
              left: `${Math.min(Math.max(((stats.zScore + 3) / 6) * 100, 0), 98)}%`,
              transform: "translateX(-50%)",
            }}
          />
        </div>
      </div>

      {/* Active trades badge */}
      {openTrades > 0 && (
        <div className="px-4 pb-2">
          <span className="text-[9px] text-green-text bg-green-dim px-1.5 py-0.5">
            {openTrades} op. abierta{openTrades > 1 ? "s" : ""}
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="border-t border-border grid grid-cols-2">
        <button
          onClick={() => onViewDetail(ratio)}
          className="flex items-center justify-center gap-1.5 py-2.5 text-[10px] text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors border-r border-border"
        >
          <Eye size={10} />
          Ver Detalle
        </button>
        <button
          onClick={() => onAddOperation(ratio)}
          className="flex items-center justify-center gap-1.5 py-2.5 text-[10px] text-muted-foreground hover:text-[#3b82f6] hover:bg-surface-2 transition-colors"
        >
          <Plus size={10} />
          Operación
        </button>
      </div>
    </div>
  )
}

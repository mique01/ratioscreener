"use client"

import { useState, useMemo } from "react"
import { SavedRatio, Trade } from "@/lib/types"
import RatioCard from "./ratio-card"
import AddOperationModal from "./add-operation-modal"
import { SlidersHorizontal, Zap, LayoutGrid } from "lucide-react"

interface TabScreenerProps {
  ratios: SavedRatio[]
  onSaveRatio: (ratio: SavedRatio) => void
  onRemoveRatio: (id: string) => void
  onAddTrade: (ratioId: string, trade: Trade) => void
  onViewDetail: (ratio: SavedRatio) => void
}

type FilterType = "all" | "overbought" | "oversold"
type SortType = "abs-z" | "z-asc" | "z-desc" | "name"

export default function TabScreener({
  ratios,
  onSaveRatio,
  onRemoveRatio,
  onAddTrade,
  onViewDetail,
}: TabScreenerProps) {
  const [assetInput, setAssetInput] = useState("KO, PEP, MCD, SBUX")
  const [filter, setFilter] = useState<FilterType>("all")
  const [sort, setSort] = useState<SortType>("abs-z")
  const [generating, setGenerating] = useState(false)
  const [operationTarget, setOperationTarget] = useState<SavedRatio | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate() {
    const assets = assetInput
      .split(/[,\s]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)

    if (assets.length < 2) {
      setError("Debes ingresar al menos 2 tickers")
      return
    }

    setError(null)
    setGenerating(true)

    try {
      const response = await fetch(`/api/screener?tickers=${encodeURIComponent(assets.join(","))}`)
      const payload = await response.json()

      if (!response.ok) {
        throw new Error(payload.error ?? "Error al generar ratios")
      }

      type ScreenerItem = {
        pair: string
        ratio: number
        median: number
        std: number
        zscore: number
      }

      const rows: ScreenerItem[] = payload.results ?? []
      rows.forEach((row) => {
        const [assetA, assetB] = row.pair.split("/")
        const id = `${assetA.toLowerCase()}-${assetB.toLowerCase()}`
        onSaveRatio({
          id,
          assetA,
          assetB,
          stats: {
            current: row.ratio,
            median: row.median,
            stdDev: row.std,
            zScore: row.zscore,
            meanReversionPct: 0,
            avgReversionDays: 0,
            avgTradeReturn: 0,
            upper2: row.median + row.std * 2,
            lower2: row.median - row.std * 2,
            upper1: row.median + row.std,
            lower1: row.median - row.std,
            totalSignals: 0,
            winRate: 0,
            avgMaxReturn: 0,
            avgDaysToTarget: 0,
            levelStats: [],
            signals: [],
          },
          history: [],
          trades: [],
          savedAt: new Date().toISOString(),
        })
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setGenerating(false)
    }
  }

  const filteredAndSorted = useMemo(() => {
    let result = [...ratios]
    if (filter === "overbought") result = result.filter((r) => r.stats.zScore > 2)
    if (filter === "oversold") result = result.filter((r) => r.stats.zScore < -2)

    result.sort((a, b) => {
      if (sort === "abs-z") return Math.abs(b.stats.zScore) - Math.abs(a.stats.zScore)
      if (sort === "z-asc") return a.stats.zScore - b.stats.zScore
      if (sort === "z-desc") return b.stats.zScore - a.stats.zScore
      if (sort === "name") return `${a.assetA}/${a.assetB}`.localeCompare(`${b.assetA}/${b.assetB}`)
      return 0
    })
    return result
  }, [ratios, filter, sort])

  const oversoldCount = ratios.filter((r) => r.stats.zScore < -2).length
  const overboughtCount = ratios.filter((r) => r.stats.zScore > 2).length

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2 text-[10px] text-[#6b7280] uppercase tracking-widest">
        <LayoutGrid size={12} />
        <span>Screener de Ratios</span>
      </div>

      {/* Generator */}
      <div className="bg-[#111111] border border-[#1a1a1a] p-4">
        <label className="block text-[10px] text-[#6b7280] uppercase tracking-wider mb-2">
          Lista de Activos (separados por coma)
        </label>
        <div className="flex gap-3">
          <input
            type="text"
            value={assetInput}
            onChange={(e) => setAssetInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
            placeholder="KO, PEP, MCD, SBUX"
            className="flex-1 bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-xs px-3 py-2 font-mono uppercase focus:outline-none focus:border-[#3b82f6] placeholder:text-[#3a3a3a]"
          />
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-5 py-2 bg-[#3b82f6] text-white text-xs font-semibold hover:bg-blue-500 transition-colors uppercase tracking-wider disabled:opacity-50 flex items-center gap-2"
          >
            <Zap size={11} />
            {generating ? "Generando..." : "Generar Ratios"}
          </button>
        </div>
        <p className="text-[10px] text-[#3a3a3a] mt-2">
          Se generarán todas las combinaciones posibles entre los activos ingresados
        </p>
        {error && (
          <p className="text-[10px] text-red-400 mt-2">{error}</p>
        )}
      </div>

      {/* Filters & Summary */}
      {ratios.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={11} className="text-[#6b7280]" />
            <div className="flex gap-1">
              {(
                [
                  { key: "all", label: `Todos (${ratios.length})` },
                  {
                    key: "overbought",
                    label: `Z > +2 (${overboughtCount})`,
                    color: "text-red-text",
                  },
                  {
                    key: "oversold",
                    label: `Z < -2 (${oversoldCount})`,
                    color: "text-green-text",
                  },
                ] as const
              ).map(({ key, label, color }) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`px-2.5 py-1 text-[10px] border transition-colors ${
                    filter === key
                      ? "border-[#3b82f6] text-[#e2e2e2] bg-blue-dim"
                      : `border-[#1a1a1a] hover:border-[#2a2a2a] ${color || "text-[#6b7280]"}`
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-[#6b7280]">Ordenar:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortType)}
              className="bg-[#0a0a0a] border border-[#2a2a2a] text-[#e2e2e2] text-[10px] px-2 py-1 font-mono focus:outline-none focus:border-[#3b82f6]"
            >
              <option value="abs-z">|Z-Score| desc</option>
              <option value="z-desc">Z-Score desc</option>
              <option value="z-asc">Z-Score asc</option>
              <option value="name">Nombre A-Z</option>
            </select>
          </div>
        </div>
      )}

      {/* Grid */}
      {filteredAndSorted.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredAndSorted.map((ratio) => (
            <RatioCard
              key={ratio.id}
              ratio={ratio}
              onViewDetail={onViewDetail}
              onAddOperation={(r) => setOperationTarget(r)}
              onRemove={onRemoveRatio}
            />
          ))}
        </div>
      ) : ratios.length > 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-xs text-[#6b7280]">
            Sin ratios con este filtro
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 border border-[#1a1a1a] flex items-center justify-center mb-4 text-[#2a2a2a]">
            <LayoutGrid size={24} />
          </div>
          <p className="text-xs text-[#6b7280]">
            Carga una lista de activos y presiona{" "}
            <span className="text-[#e2e2e2]">Generar Ratios</span>
          </p>
          <p className="text-[10px] text-[#3a3a3a] mt-1">
            Los ratios guardados desde &quot;Comparar 2 Activos&quot; también aparecen aquí
          </p>
        </div>
      )}

      {/* Operation modal */}
      {operationTarget && (
        <AddOperationModal
          ratioId={operationTarget.id}
          assetA={operationTarget.assetA}
          assetB={operationTarget.assetB}
          currentRatio={operationTarget.stats.current}
          onAdd={onAddTrade}
          onClose={() => setOperationTarget(null)}
        />
      )}
    </div>
  )
}

"use client"

import { RatioStats } from "@/lib/types"

interface TerminalStatsProps {
  stats: RatioStats
  assetA: string
  assetB: string
}

function pad(str: string, width: number, align: "left" | "right" = "left") {
  const s = String(str)
  if (align === "right") return s.padStart(width)
  return s.padEnd(width)
}

export default function TerminalStats({ stats, assetA, assetB }: TerminalStatsProps) {
  // Guard against undefined fields (pre-existing saved ratios may lack new fields)
  const signals = stats.signals ?? []
  const levelStats = stats.levelStats ?? []
  const totalSignals = stats.totalSignals ?? signals.length
  const winRate = stats.winRate ?? 0
  const avgMaxReturn = stats.avgMaxReturn ?? 0
  const avgDaysToTarget = stats.avgDaysToTarget ?? 0

  return (
    <div className="bg-background border border-border p-5 font-mono text-xs leading-5 overflow-x-auto">
      {/* Header */}
      <p className="text-muted-foreground mb-3">Descargando datos...</p>

      {/* RATIO STATS */}
      <section className="mb-4">
        <p className="text-foreground mb-0.5">RATIO STATS</p>
        <p className="text-border-bright mb-1">{"------------------"}</p>
        <p>
          <span className="text-muted-foreground">ratio actual: </span>
          <span className="text-foreground">{stats.current.toFixed(3)}</span>
        </p>
        <p>
          <span className="text-muted-foreground">mediana: </span>
          <span className="text-foreground">{stats.median.toFixed(3)}</span>
        </p>
        <p>
          <span className="text-muted-foreground">desvio: </span>
          <span className="text-foreground">{stats.stdDev.toFixed(3)}</span>
        </p>
        <p>
          <span className="text-[#9ca3af]">+1σ: </span>
          <span className="text-[#22c55e]">{stats.upper1.toFixed(3)}</span>
        </p>
        <p>
          <span className="text-[#9ca3af]">-1σ: </span>
          <span className="text-[#a855f7]">{stats.lower1.toFixed(3)}</span>
        </p>
        <p>
          <span className="text-[#9ca3af]">+2σ: </span>
          <span className="text-[#f97316]">{stats.upper2.toFixed(3)}</span>
        </p>
        <p>
          <span className="text-[#9ca3af]">-2σ: </span>
          <span className="text-[#06b6d4]">{stats.lower2.toFixed(3)}</span>
        </p>
      </section>

      {/* RESULTADOS OPCIONES */}
      <section className="mb-4">
        <p className="text-foreground mb-0.5">RESULTADOS OPCIONES</p>
        <p className="text-border-bright mb-1">{"----------------------"}</p>
        <p>
          <span className="text-muted-foreground">señales totales: </span>
          <span className="text-foreground">{totalSignals}</span>
        </p>
        <p>
          <span className="text-muted-foreground">win rate: </span>
          <span className={winRate >= 0.7 ? "text-[#22c55e]" : "text-[#f97316]"}>
            {(winRate * 100).toFixed(1)} %
          </span>
        </p>
        <p>
          <span className="text-muted-foreground">retorno máximo promedio: </span>
          <span className="text-[#22c55e]">{(avgMaxReturn * 100).toFixed(2)} %</span>
        </p>
        <p>
          <span className="text-muted-foreground">dias promedio al target: </span>
          <span className="text-foreground">{avgDaysToTarget.toFixed(1)}</span>
        </p>
      </section>

      {/* COMPARACION POR NIVEL */}
      {levelStats.filter((ls) => ls.maxReturn30d > 0).length > 0 && (
        <section className="mb-4">
          <p className="text-foreground mb-1">COMPARACION POR NIVEL</p>
          {/* Header row */}
          <p className="text-muted-foreground">
            {"       "}
            {pad("max_return_30d", 16)}
            {"success"}
          </p>
          <p className="text-muted-foreground mb-0.5">level</p>
          {levelStats.map((ls) => (
            <p key={ls.level}>
              <span className="text-foreground">{pad(ls.level, 5)}</span>
              <span className="text-foreground">{pad(ls.maxReturn30d.toFixed(6), 16)}</span>
              <span className={ls.successRate >= 1 ? "text-[#22c55e]" : "text-[#f97316]"}>
                {ls.successRate.toFixed(1)}
              </span>
            </p>
          ))}
        </section>
      )}

      {/* SEÑALES */}
      {signals.length > 0 && (
        <section>
          <p className="text-foreground mb-1">SEÑALES</p>
          {/* Header */}
          <p className="text-muted-foreground mb-0.5">
            {"  "}
            {pad("entry", 13)}
            {pad("signal", 8)}
            {pad("level", 6)}
            {pad("max_return_30d", 16)}
            {pad("days_to_target", 16)}
            {"success"}
          </p>
          {signals.map((s, i) => (
            <p key={i}>
              <span className="text-muted-foreground">{pad(String(i), 2)} </span>
              <span className="text-foreground">{pad(s.entry, 13)}</span>
              <span className={s.signal === "LONG" ? "text-[#22c55e]" : "text-[#ef4444]"}>
                {pad(s.signal, 8)}
              </span>
              <span className="text-foreground">{pad(s.level, 6)}</span>
              <span className="text-foreground">{pad(s.maxReturn30d.toFixed(6), 16)}</span>
              <span className="text-foreground">{pad(String(s.daysToTarget), 16)}</span>
              <span className={s.success ? "text-[#22c55e]" : "text-[#ef4444]"}>
                {s.success ? "True" : "False"}
              </span>
            </p>
          ))}
        </section>
      )}

      {signals.length === 0 && (
        <p className="text-border-bright mt-2">Sin señales en el período analizado.</p>
      )}
    </div>
  )
}

"use client"

import { Trade } from "@/lib/types"
import { differenceInDays } from "date-fns"
import { CheckCircle, Circle } from "lucide-react"
import { cn } from "@/lib/utils"

interface OperationsTableProps {
  trades: Trade[]
  currentRatio: number
  onCloseTrade?: (tradeId: string, closeRatio: number) => void
}

function computePnl(trade: Trade, currentRatio: number): number {
  const exitRatio =
    trade.status === "closed" && trade.closeRatio
      ? trade.closeRatio
      : currentRatio
  if (trade.type === "long") {
    return ((exitRatio - trade.entryRatio) / trade.entryRatio) * 100
  } else {
    return ((trade.entryRatio - exitRatio) / trade.entryRatio) * 100
  }
}

function getDaysOpen(trade: Trade): number {
  const end =
    trade.status === "closed" && trade.closeDate
      ? new Date(trade.closeDate)
      : new Date()
  return differenceInDays(end, new Date(trade.date))
}

export default function OperationsTable({
  trades,
  currentRatio,
  onCloseTrade,
}: OperationsTableProps) {
  if (!trades.length) {
    return (
      <div className="text-center py-8 text-[#6b7280] text-xs border border-[#1a1a1a]">
        Sin operaciones registradas
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs font-mono border-collapse">
        <thead>
          <tr className="border-b border-[#1a1a1a]">
            {["Fecha", "Tipo", "Entrada", "Actual", "PnL %", "Días", "Estado"].map((h) => (
              <th
                key={h}
                className="text-left px-3 py-2 text-[10px] text-[#6b7280] uppercase tracking-wider font-medium"
              >
                {h}
              </th>
            ))}
            {onCloseTrade && <th className="px-3 py-2" />}
          </tr>
        </thead>
        <tbody>
          {trades.map((trade) => {
            const pnl = computePnl(trade, currentRatio)
            const days = getDaysOpen(trade)
            const exitRatio =
              trade.status === "closed" && trade.closeRatio
                ? trade.closeRatio
                : currentRatio

            return (
              <tr
                key={trade.id}
                className="border-b border-[#111111] hover:bg-[#111111] transition-colors"
              >
                <td className="px-3 py-2 text-[#6b7280]">{trade.date}</td>
                <td className="px-3 py-2">
                  <span
                    className={cn(
                      "text-[10px] font-semibold px-1.5 py-0.5 uppercase",
                      trade.type === "long"
                        ? "bg-green-dim text-green-text"
                        : "bg-red-dim text-red-text"
                    )}
                  >
                    {trade.type === "long" ? "LONG" : "SHORT"}
                  </span>
                </td>
                <td className="px-3 py-2 text-[#e2e2e2]">
                  {trade.entryRatio.toFixed(4)}
                </td>
                <td className="px-3 py-2 text-[#3b82f6]">
                  {exitRatio.toFixed(4)}
                </td>
                <td
                  className={cn(
                    "px-3 py-2 font-semibold",
                    pnl >= 0 ? "text-green-text" : "text-red-text"
                  )}
                >
                  {pnl >= 0 ? "+" : ""}
                  {pnl.toFixed(2)}%
                </td>
                <td className="px-3 py-2 text-[#6b7280]">{days}d</td>
                <td className="px-3 py-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[10px] uppercase",
                      trade.status === "open"
                        ? "text-green-text"
                        : "text-[#6b7280]"
                    )}
                  >
                    {trade.status === "open" ? (
                      <Circle size={8} className="fill-current" />
                    ) : (
                      <CheckCircle size={8} />
                    )}
                    {trade.status === "open" ? "ABIERTA" : "CERRADA"}
                  </span>
                </td>
                {onCloseTrade && (
                  <td className="px-3 py-2">
                    {trade.status === "open" && (
                      <button
                        onClick={() =>
                          onCloseTrade(trade.id, currentRatio)
                        }
                        className="text-[10px] text-[#6b7280] hover:text-[#e2e2e2] border border-[#2a2a2a] hover:border-[#3a3a3a] px-2 py-0.5 transition-colors"
                      >
                        Cerrar
                      </button>
                    )}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>

      {/* Comment footnotes */}
      {trades.some((t) => t.comment) && (
        <div className="mt-3 space-y-1">
          {trades
            .filter((t) => t.comment)
            .map((t) => (
              <p key={t.id} className="text-[10px] text-[#6b7280]">
                <span className="text-[#3a3a3a]">[{t.date}]</span> {t.comment}
              </p>
            ))}
        </div>
      )}
    </div>
  )
}

"use client"

import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { RatioDataPoint, RatioStats } from "@/lib/types"
import { format } from "date-fns"

interface RatioChartProps {
  history: RatioDataPoint[]
  stats: RatioStats
  height?: number
  showLegend?: boolean
}

interface TooltipPayload {
  dataKey: string
  value: number
  color: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  const ratio = payload.find((p) => p.dataKey === "ratio")
  return (
    <div className="bg-surface-2 border border-border px-3 py-2 text-xs font-mono">
      <p className="text-muted-foreground mb-1">{label}</p>
      {ratio && (
        <p className="text-foreground">
          Ratio: <span className="text-[#818cf8] font-semibold">{Number(ratio.value).toFixed(4)}</span>
        </p>
      )}
    </div>
  )
}

function formatXAxis(tick: string, data: RatioDataPoint[]): string {
  if (!tick) return ""
  try {
    const idx = data.findIndex((d) => d.date === tick)
    if (idx === 0 || idx === Math.floor(data.length / 2) || idx === data.length - 1) {
      return format(new Date(tick), "MMM yy")
    }
    return ""
  } catch {
    return ""
  }
}

export default function RatioChart({
  history,
  stats,
  height = 300,
  showLegend = false,
}: RatioChartProps) {
  const chartData = history.map((d) => ({
    ...d,
    median: stats.median,
    upper1: stats.upper1,
    lower1: stats.lower1,
    upper2: stats.upper2,
    lower2: stats.lower2,
    band2High: stats.upper2,
    band2Low: stats.lower2,
    band1High: stats.upper1,
    band1Low: stats.lower1,
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart
        data={chartData}
        margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="2 4"
          stroke="#2e2e37"
          vertical={false}
        />
        <XAxis
          dataKey="date"
          tick={{ fill: "#9da3ae", fontSize: 10, fontFamily: "monospace" }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(tick) => formatXAxis(tick, history)}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: "#9da3ae", fontSize: 10, fontFamily: "monospace" }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => v.toFixed(2)}
          width={50}
          domain={([dataMin, dataMax]: [number, number]) => {
            // Extend domain to always include ±2σ lines, then add padding
            const allMin = Math.min(dataMin, stats.lower2)
            const allMax = Math.max(dataMax, stats.upper2)
            const padding = (allMax - allMin) * 0.08
            return [
              parseFloat((allMin - padding).toFixed(4)),
              parseFloat((allMax + padding).toFixed(4)),
            ]
          }}
        />
        <Tooltip content={<CustomTooltip />} />
        {/* +2σ line — orange dashed */}
        <ReferenceLine
          y={stats.upper2}
          stroke="#f97316"
          strokeDasharray="6 3"
          strokeWidth={1.2}
          label={{
            value: "+2σ",
            fill: "#f97316",
            fontSize: 9,
            fontFamily: "monospace",
            position: "insideTopRight",
          }}
        />
        {/* +1σ line — green dotted */}
        <ReferenceLine
          y={stats.upper1}
          stroke="#22c55e"
          strokeDasharray="1 4"
          strokeWidth={1.2}
          label={{
            value: "+1σ",
            fill: "#22c55e",
            fontSize: 9,
            fontFamily: "monospace",
            position: "insideTopRight",
          }}
        />
        {/* Median — red dashed */}
        <ReferenceLine
          y={stats.median}
          stroke="#ef4444"
          strokeDasharray="6 3"
          strokeWidth={1.5}
          label={{
            value: "Med",
            fill: "#ef4444",
            fontSize: 9,
            fontFamily: "monospace",
            position: "insideTopRight",
          }}
        />
        {/* -1σ line — purple dotted */}
        <ReferenceLine
          y={stats.lower1}
          stroke="#a855f7"
          strokeDasharray="1 4"
          strokeWidth={1.2}
          label={{
            value: "-1σ",
            fill: "#a855f7",
            fontSize: 9,
            fontFamily: "monospace",
            position: "insideBottomRight",
          }}
        />
        {/* -2σ line — cyan dashed */}
        <ReferenceLine
          y={stats.lower2}
          stroke="#06b6d4"
          strokeDasharray="6 3"
          strokeWidth={1.2}
          label={{
            value: "-2σ",
            fill: "#06b6d4",
            fontSize: 9,
            fontFamily: "monospace",
            position: "insideBottomRight",
          }}
        />

        {/* Ratio line — blue/indigo */}
        <Line
          type="monotone"
          dataKey="ratio"
          stroke="#818cf8"
          strokeWidth={1.5}
          dot={false}
          isAnimationActive={false}
          name="Ratio"
        />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

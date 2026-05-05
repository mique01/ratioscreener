import { cn } from "@/lib/utils"

interface ZScoreBadgeProps {
  zScore: number
  size?: "sm" | "md" | "lg"
  showLabel?: boolean
}

export function ZScoreBadge({ zScore, size = "md", showLabel = true }: ZScoreBadgeProps) {
  const abs = Math.abs(zScore)
  const isBullish = zScore < -2
  const isBearish = zScore > 2
  const isWarm = abs >= 1 && abs < 2

  const colorClass = isBullish
    ? "text-green-text bg-green-dim border-green"
    : isBearish
    ? "text-red-text bg-red-dim border-red"
    : isWarm
    ? "text-amber border-amber bg-amber/10"
    : "text-[#6b7280] border-[#2a2a2a] bg-[#1a1a1a]"

  const sizeClass =
    size === "sm"
      ? "text-[10px] px-1.5 py-0.5"
      : size === "lg"
      ? "text-xl px-3 py-1.5 font-bold"
      : "text-xs px-2 py-0.5"

  return (
    <span
      className={cn(
        "font-mono font-semibold border rounded-sm inline-flex items-center gap-1",
        colorClass,
        sizeClass
      )}
    >
      {showLabel && size !== "lg" && (
        <span className="opacity-60 font-normal">Z</span>
      )}
      {zScore > 0 ? "+" : ""}
      {zScore.toFixed(2)}
    </span>
  )
}

export function ZScoreState({ zScore }: { zScore: number }) {
  if (zScore < -2) return <span className="text-green-text text-[10px] font-semibold uppercase tracking-wider">CHEAP</span>
  if (zScore > 2) return <span className="text-red-text text-[10px] font-semibold uppercase tracking-wider">EXPENSIVE</span>
  return <span className="text-[#6b7280] text-[10px] font-semibold uppercase tracking-wider">NEUTRAL</span>
}

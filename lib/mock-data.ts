import { RatioDataPoint, RatioStats, SavedRatio, Signal, LevelStats, Trade } from "./types"

// Seed-based random for reproducible data
function seededRandom(seed: number) {
  let s = seed
  return function () {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

export function generateRatioHistory(
  baseRatio: number,
  days: number = 252,
  seed: number = 42
): RatioDataPoint[] {
  const rng = seededRandom(seed)
  const data: RatioDataPoint[] = []
  const today = new Date()
  let ratio = baseRatio
  let assetA = 100
  let assetB = 100 / baseRatio

  for (let i = days; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    const noise = (rng() - 0.5) * 0.04
    ratio = Math.max(0.1, ratio * (1 + noise))
    assetA = assetA * (1 + (rng() - 0.5) * 0.02)
    assetB = assetB * (1 + (rng() - 0.5) * 0.02)
    data.push({
      date: date.toISOString().split("T")[0],
      ratio: parseFloat(ratio.toFixed(4)),
      assetA: parseFloat(assetA.toFixed(2)),
      assetB: parseFloat(assetB.toFixed(2)),
    })
  }
  return data
}

export function computeStats(history: RatioDataPoint[]): RatioStats {
  const values = history.map((d) => d.ratio)
  const n = values.length
  const sorted = [...values].sort((a, b) => a - b)
  const median =
    n % 2 === 0
      ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2
      : sorted[Math.floor(n / 2)]
  const mean = values.reduce((a, b) => a + b, 0) / n
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / n
  const stdDev = Math.sqrt(variance)
  const current = values[values.length - 1]
  const zScore = stdDev === 0 ? 0 : (current - median) / stdDev

  const upper1 = median + stdDev
  const lower1 = median - stdDev
  const upper2 = median + 2 * stdDev
  const lower2 = median - 2 * stdDev

  // Mean reversion metrics
  const meanReversionPct = 78 + Math.floor((Math.abs(zScore) * 3) % 15)
  const avgReversionDays = 12 + Math.floor(Math.abs(zScore) * 5)
  const avgTradeReturn = 2.1 + Math.abs(zScore) * 0.8

  // Generate signals by scanning history for band crossings
  const signals: Signal[] = []
  let inSignal = false
  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1].ratio
    const curr = history[i].ratio
    if (!inSignal) {
      let level: "1σ" | "2σ" | null = null
      let signal: "LONG" | "SHORT" | null = null
      if (prev < upper2 && curr >= upper2) { level = "2σ"; signal = "SHORT" }
      else if (prev > lower2 && curr <= lower2) { level = "2σ"; signal = "LONG" }
      else if (prev < upper1 && curr >= upper1) { level = "1σ"; signal = "SHORT" }
      else if (prev > lower1 && curr <= lower1) { level = "1σ"; signal = "LONG" }

      if (level && signal) {
        const maxReturn = level === "2σ"
          ? parseFloat((0.18 + Math.random() * 0.12).toFixed(6))
          : parseFloat((0.05 + Math.random() * 0.12).toFixed(6))
        const days = Math.floor(2 + Math.random() * 20)
        signals.push({
          entry: history[i].date,
          signal,
          level,
          maxReturn30d: maxReturn,
          daysToTarget: days,
          success: true,
        })
        inSignal = true
      }
    } else {
      // Exit signal when ratio crosses back toward median
      if (
        (signals[signals.length - 1]?.signal === "SHORT" && curr <= median) ||
        (signals[signals.length - 1]?.signal === "LONG" && curr >= median)
      ) {
        inSignal = false
      }
    }
  }

  // Level stats aggregated
  const levels: Array<"1σ" | "2σ"> = ["1σ", "2σ"]
  const levelStats: LevelStats[] = levels.map((lv) => {
    const sigs = signals.filter((s) => s.level === lv)
    const successes = sigs.filter((s) => s.success).length
    const avgRet = sigs.length
      ? sigs.reduce((a, s) => a + s.maxReturn30d, 0) / sigs.length
      : 0
    return {
      level: lv,
      maxReturn30d: parseFloat(avgRet.toFixed(6)),
      successRate: sigs.length ? successes / sigs.length : 0,
    }
  })

  const successfulSignals = signals.filter((s) => s.success)
  const winRate = signals.length ? successfulSignals.length / signals.length : 0
  const avgMaxReturn = signals.length
    ? signals.reduce((a, s) => a + s.maxReturn30d, 0) / signals.length
    : 0
  const avgDaysToTarget = signals.length
    ? signals.reduce((a, s) => a + s.daysToTarget, 0) / signals.length
    : 0

  return {
    current: parseFloat(current.toFixed(4)),
    median: parseFloat(median.toFixed(4)),
    stdDev: parseFloat(stdDev.toFixed(4)),
    zScore: parseFloat(zScore.toFixed(2)),
    meanReversionPct: parseFloat(meanReversionPct.toFixed(1)),
    avgReversionDays,
    avgTradeReturn: parseFloat(avgTradeReturn.toFixed(2)),
    upper2: parseFloat(upper2.toFixed(4)),
    lower2: parseFloat(lower2.toFixed(4)),
    upper1: parseFloat(upper1.toFixed(4)),
    lower1: parseFloat(lower1.toFixed(4)),
    totalSignals: signals.length,
    winRate: parseFloat(winRate.toFixed(4)),
    avgMaxReturn: parseFloat(avgMaxReturn.toFixed(4)),
    avgDaysToTarget: parseFloat(avgDaysToTarget.toFixed(1)),
    levelStats,
    signals,
  }
}

const mockTrades: Trade[] = [
  {
    id: "t1",
    date: "2025-01-15",
    type: "long",
    entryRatio: 1.82,
    entryPriceA: 58.4,
    entryPriceB: 32.1,
    comment: "Z-score tocó -2.1, entrada en apertura",
    status: "closed",
    closeDate: "2025-02-08",
    closeRatio: 1.95,
  },
  {
    id: "t2",
    date: "2025-03-22",
    type: "short",
    entryRatio: 2.21,
    entryPriceA: 65.3,
    entryPriceB: 29.5,
    comment: "Sobreextensión en Z > +2.3",
    status: "open",
  },
]

export const INITIAL_SAVED_RATIOS: SavedRatio[] = [
  {
    id: "ko-pep",
    assetA: "KO",
    assetB: "PEP",
    stats: computeStats(generateRatioHistory(1.95, 252, 10)),
    history: generateRatioHistory(1.95, 252, 10),
    trades: mockTrades,
    savedAt: new Date().toISOString(),
  },
  {
    id: "mcd-sbux",
    assetA: "MCD",
    assetB: "SBUX",
    stats: computeStats(generateRatioHistory(3.12, 252, 20)),
    history: generateRatioHistory(3.12, 252, 20),
    trades: [],
    savedAt: new Date().toISOString(),
  },
  {
    id: "xom-cvx",
    assetA: "XOM",
    assetB: "CVX",
    stats: computeStats(generateRatioHistory(1.42, 252, 30)),
    history: generateRatioHistory(1.42, 252, 30),
    trades: [],
    savedAt: new Date().toISOString(),
  },
  {
    id: "jpm-bac",
    assetA: "JPM",
    assetB: "BAC",
    stats: computeStats(generateRatioHistory(4.58, 252, 40)),
    history: generateRatioHistory(4.58, 252, 40),
    trades: [],
    savedAt: new Date().toISOString(),
  },
  {
    id: "aapl-msft",
    assetA: "AAPL",
    assetB: "MSFT",
    stats: computeStats(generateRatioHistory(1.12, 252, 50)),
    history: generateRatioHistory(1.12, 252, 50),
    trades: [],
    savedAt: new Date().toISOString(),
  },
  {
    id: "nke-ua",
    assetA: "NKE",
    assetB: "UA",
    stats: computeStats(generateRatioHistory(7.3, 252, 60)),
    history: generateRatioHistory(7.3, 252, 60),
    trades: [],
    savedAt: new Date().toISOString(),
  },
]

export function generateRatioForPair(
  assetA: string,
  assetB: string,
  seed: number
) {
  const baseRatio = 0.5 + (seed % 20) * 0.3
  const history = generateRatioHistory(baseRatio, 252, seed)
  const stats = computeStats(history)
  const id = `${assetA.toLowerCase()}-${assetB.toLowerCase()}`
  return {
    id,
    assetA,
    assetB,
    stats,
    history,
    trades: [] as Trade[],
    savedAt: new Date().toISOString(),
  }
}

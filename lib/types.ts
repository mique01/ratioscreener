export interface RatioDataPoint {
  date: string
  ratio: number
  assetA: number
  assetB: number
}

export interface Signal {
  entry: string      // date string e.g. "2024-06-17"
  signal: "LONG" | "SHORT"
  level: "1σ" | "2σ"
  maxReturn30d: number
  daysToTarget: number
  success: boolean
}

export interface LevelStats {
  level: "1σ" | "2σ"
  maxReturn30d: number
  successRate: number   // 0–1
}

export interface RatioStats {
  current: number
  median: number
  stdDev: number
  zScore: number
  meanReversionPct: number
  avgReversionDays: number
  avgTradeReturn: number
  upper2: number
  lower2: number
  upper1: number
  lower1: number
  // Terminal output fields
  totalSignals: number
  winRate: number       // 0–1
  avgMaxReturn: number  // decimal e.g. 0.1352
  avgDaysToTarget: number
  levelStats: LevelStats[]
  signals: Signal[]
}

export type TradeType = "long" | "short"
export type TradeStatus = "open" | "closed"

export interface Trade {
  id: string
  date: string
  type: TradeType
  entryRatio: number
  entryPriceA?: number
  entryPriceB?: number
  comment?: string
  status: TradeStatus
  closeDate?: string
  closeRatio?: number
}

export interface SavedRatio {
  id: string
  assetA: string
  assetB: string
  stats: RatioStats
  history: RatioDataPoint[]
  trades: Trade[]
  savedAt: string
}

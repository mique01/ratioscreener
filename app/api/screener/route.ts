import { NextRequest, NextResponse } from "next/server"

interface PythonScreenerItem {
  pair: string
  ratio: number
  median: number
  std: number
  zscore: number
}

interface PythonScreenerResponse {
  results: PythonScreenerItem[]
}

const PYTHON_API_BASE = process.env.PYTHON_API_BASE ?? "http://127.0.0.1:8000"

export async function GET(request: NextRequest) {
  const tickers = request.nextUrl.searchParams.get("tickers")

  if (!tickers) {
    return NextResponse.json({ error: "Falta query param: tickers" }, { status: 400 })
  }

  try {
    const response = await fetch(
      `${PYTHON_API_BASE}/screener?tickers=${encodeURIComponent(tickers)}`,
      { cache: "no-store" }
    )

    if (!response.ok) {
      const message = await response.text()
      return NextResponse.json(
        { error: `Error en backend Python: ${message}` },
        { status: response.status }
      )
    }

    const data: PythonScreenerResponse = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      { error: `No se pudo conectar al backend Python: ${String(error)}` },
      { status: 502 }
    )
  }
}

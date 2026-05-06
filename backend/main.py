from __future__ import annotations

from itertools import combinations
from statistics import median
from typing import List

import numpy as np
import yfinance as yf
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel

app = FastAPI(title="Ratio Screener API")


class RatioResponse(BaseModel):
    pair: str
    ratio: float
    median: float
    std: float
    zscore: float


class ScreenerResponse(BaseModel):
    results: List[RatioResponse]


def _get_close_series(ticker: str, period: str = "1y"):
    data = yf.download(ticker, period=period, auto_adjust=True, progress=False)
    if data.empty or "Close" not in data:
        raise HTTPException(status_code=404, detail=f"Sin datos para ticker: {ticker}")
    return data["Close"].dropna()


def _compute_ratio_metrics(asset_a: str, asset_b: str) -> RatioResponse:
    close_a = _get_close_series(asset_a)
    close_b = _get_close_series(asset_b)

    aligned = close_a.to_frame("a").join(close_b.to_frame("b"), how="inner").dropna()
    if aligned.empty:
        raise HTTPException(status_code=422, detail=f"No hay fechas en común para {asset_a}/{asset_b}")

    ratio_series = aligned["a"] / aligned["b"]

    current_ratio = float(ratio_series.iloc[-1])
    hist_median = float(median(ratio_series.tolist()))
    hist_std = float(np.std(ratio_series.values, ddof=0))
    zscore = 0.0 if hist_std == 0 else float((current_ratio - hist_median) / hist_std)

    return RatioResponse(
        pair=f"{asset_a}/{asset_b}",
        ratio=round(current_ratio, 4),
        median=round(hist_median, 4),
        std=round(hist_std, 4),
        zscore=round(zscore, 4),
    )


@app.get("/ratio", response_model=RatioResponse)
def ratio(a: str = Query(..., min_length=1), b: str = Query(..., min_length=1)):
    return _compute_ratio_metrics(a.upper(), b.upper())


@app.get("/screener", response_model=ScreenerResponse)
def screener(tickers: str = Query(..., min_length=3)):
    symbols = [s.strip().upper() for s in tickers.split(",") if s.strip()]
    if len(symbols) < 2:
        raise HTTPException(status_code=400, detail="Debes enviar al menos 2 tickers")

    pairs = list(combinations(symbols, 2))
    results = [_compute_ratio_metrics(a, b) for a, b in pairs]
    return ScreenerResponse(
        results=sorted(results, key=lambda x: x.zscore, reverse=True)
    )

!pip install yfinance statsmodels plotly --quiet

import yfinance as yf
import pandas as pd
import numpy as np
import plotly.graph_objects as go
from statsmodels.tsa.stattools import adfuller, coint

# =========================
# INPUTS
# =========================

ticker1 = input("Ticker 1: ").upper().strip()
ticker2 = input("Ticker 2: ").upper().strip()
start_year = input("Año inicial: ").strip()

start_date = f"{start_year}-01-01"
window_days = 30
target_return = 0.05   # 🔥 CLAVE: 5%

# =========================
# DATA
# =========================

print("\nDescargando datos...")

data = yf.download([ticker1, ticker2], start=start_date, auto_adjust=True, progress=False)
prices = data["Close"][[ticker1, ticker2]].dropna()

ratio = prices[ticker1] / prices[ticker2]

# =========================
# STATS BASE
# =========================

median = ratio.median()
std = ratio.std()

upper1 = median + std
lower1 = median - std
upper2 = median + 2*std
lower2 = median - 2*std

# =========================
# STATS ROBUSTOS
# =========================

spread = np.log(prices[ticker1]) - np.log(prices[ticker2])

corr = prices[ticker1].corr(prices[ticker2])
adf_p = adfuller(spread)[1]
coint_p = coint(np.log(prices[ticker1]), np.log(prices[ticker2]))[1]

lag = spread.shift(1).dropna()
ret = spread.diff().dropna()
beta = np.polyfit(lag, ret, 1)[0]
half_life = -np.log(2)/beta if beta < 0 else np.inf

# =========================
# PRINT STATS
# =========================

print("\nSTATS ROBUSTOS")
print("----------------------")
print("corr:", round(corr,3))
print("adf_p:", round(adf_p,4))
print("coint_p:", round(coint_p,4))
print("half_life:", round(half_life,1))

# =========================
# BACKTEST
# =========================

signals = []
i = 1

while i < len(ratio) - window_days:

    r = ratio.iloc[i]
    r_prev = ratio.iloc[i-1]

    signal = None
    level = None

    if r_prev < upper2 and r >= upper2:
        signal = "SHORT"
        level = "2σ"
    elif r_prev > lower2 and r <= lower2:
        signal = "LONG"
        level = "2σ"
    elif r_prev < upper1 and r >= upper1:
        signal = "SHORT"
        level = "1σ"
    elif r_prev > lower1 and r <= lower1:
        signal = "LONG"
        level = "1σ"

    if signal is None:
        i += 1
        continue

    p1_start = prices[ticker1].iloc[i]
    p2_start = prices[ticker2].iloc[i]

    best_return = -999
    days_to_target = None

    for j in range(i+1, i+window_days):

        p1 = prices[ticker1].iloc[j]
        p2 = prices[ticker2].iloc[j]

        ret1 = p1/p1_start - 1
        ret2 = p2/p2_start - 1

        if signal == "SHORT":
            pair_return = -ret1 + ret2
        else:
            pair_return = ret1 - ret2

        if pair_return > best_return:
            best_return = pair_return

        # 🔥 ahora medimos cuando alcanza 5%
        if pair_return >= target_return and days_to_target is None:
            days_to_target = j - i

    # 🔥 CORRECCIÓN CLAVE
    success = best_return >= target_return

    signals.append({
        "entry": ratio.index[i],
        "signal": signal,
        "level": level,
        "max_return_30d": best_return,
        "days_to_target": days_to_target,
        "success": success
    })

    i += window_days

signals = pd.DataFrame(signals)

# =========================
# RESULTADOS
# =========================

print("\nRESULTADOS")
print("----------------------")

print("señales totales:", len(signals))

if len(signals) > 0:

    winrate = signals["success"].mean()
    avg_return = signals["max_return_30d"].mean()

    print("win rate (>=5%):", round(winrate*100,2), "%")
    print("retorno promedio:", round(avg_return*100,2), "%")

    print("\nCOMPARACION POR NIVEL")
    print(signals.groupby("level")[["max_return_30d","success"]].mean())

    print("\nSEÑALES")
    print(signals.tail(10))

    # =========================
    # INTERPRETACIÓN AUTOMÁTICA
    # =========================

    print("\nINTERPRETACIÓN")
    print("----------------------")

    if winrate > 0.7:
        print("🔥 Estrategia FUERTE (alta probabilidad de alcanzar +5%)")
    elif winrate > 0.5:
        print("⚠️ Estrategia MODERADA")
    else:
        print("❌ Estrategia DÉBIL")

    if adf_p < 0.05:
        print("✔ El par tiene mean reversion estadística")
    else:
        print("⚠️ El par NO es mean reverting (esto es trading táctico)")

    if half_life < 60:
        print("✔ Reversión rápida (bueno para 30 días)")
    else:
        print("⚠️ Reversión lenta (puede fallar en ventana 30d)")

else:
    print("❌ No hubo señales")

# =========================
# GRAFICO
# =========================

fig = go.Figure()

fig.add_trace(go.Scatter(x=ratio.index, y=ratio, name="Ratio"))
fig.add_trace(go.Scatter(x=ratio.index, y=[median]*len(ratio), name="Mediana", line=dict(dash="dash")))
fig.add_trace(go.Scatter(x=ratio.index, y=[upper1]*len(ratio), name="+1σ", line=dict(dash="dot")))
fig.add_trace(go.Scatter(x=ratio.index, y=[lower1]*len(ratio), name="-1σ", line=dict(dash="dot")))
fig.add_trace(go.Scatter(x=ratio.index, y=[upper2]*len(ratio), name="+2σ", line=dict(dash="dash")))
fig.add_trace(go.Scatter(x=ratio.index, y=[lower2]*len(ratio), name="-2σ", line=dict(dash="dash")))

fig.update_layout(
    title=f"Ratio {ticker1}/{ticker2}",
    template="plotly_dark",
    height=600
)

fig.show()
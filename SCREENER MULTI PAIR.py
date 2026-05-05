# ==========================================
# SCREENER MULTI-PAIR POR SECTORES
# Ratio trading + target 5% en 30 días
# ==========================================

!pip install yfinance statsmodels plotly --quiet

import yfinance as yf
import pandas as pd
import numpy as np
import itertools
from statsmodels.tsa.stattools import adfuller, coint

# ==========================================
# LISTA DE EMPRESAS POR SECTOR
# ==========================================

sector_groups = {
    "energy_oil_gas": ["OXY", "SLB", "APA", "CVE", "WMB"],

    "financials_banks_fintech": ["BAC", "WFC", "USB", "SCHW", "SOFI"],

    "travel_airlines_cruises": ["AAL", "DAL", "UAL", "LUV", "CCL"],

    "tech_hardware_semis": ["INTC", "CSCO", "AMKR", "ALGM", "MXL"],

    "metals_miners": ["FCX", "PAAS", "AG", "CDE", "HL"],

    "healthcare_medtech_biotech": ["ABT", "MRNA", "DXCM", "MDT", "BSX"]
}

tickers = sorted(list(set([t for group in sector_groups.values() for t in group])))

# ==========================================
# PARÁMETROS
# ==========================================

start_date = "2022-01-01"

window_days = 30
target_return = 0.05

min_signals = 3   # mínimo de señales históricas para considerar el par

# ==========================================
# DESCARGA DE DATOS
# ==========================================

print("Descargando datos...")
print("Tickers:", tickers)

data = yf.download(
    tickers,
    start=start_date,
    auto_adjust=True,
    progress=False
)["Close"]

# eliminar columnas completamente vacías
data = data.dropna(axis=1, how="all")

print("\nDatos descargados correctamente.")
print("Tickers disponibles:", list(data.columns))


# ==========================================
# FUNCIÓN DE HALF-LIFE
# ==========================================

def calculate_half_life(spread):
    spread = spread.dropna()

    if len(spread) < 50:
        return np.inf

    lag = spread.shift(1).dropna()
    delta = spread.diff().dropna()

    common_index = lag.index.intersection(delta.index)
    lag = lag.loc[common_index]
    delta = delta.loc[common_index]

    if len(lag) < 50:
        return np.inf

    try:
        beta = np.polyfit(lag, delta, 1)[0]

        if beta >= 0:
            return np.inf

        hl = -np.log(2) / beta
        return hl

    except:
        return np.inf


# ==========================================
# FUNCIÓN DE ANÁLISIS DE PAR
# ==========================================

def analyze_pair(ticker1, ticker2, prices):

    pair_prices = prices[[ticker1, ticker2]].dropna()

    if len(pair_prices) < window_days + 100:
        return None, None

    s1 = pair_prices[ticker1]
    s2 = pair_prices[ticker2]

    ratio = s1 / s2

    median = ratio.median()
    std = ratio.std()

    if std == 0 or np.isnan(std):
        return None, None

    upper1 = median + std
    lower1 = median - std

    upper2 = median + 2 * std
    lower2 = median - 2 * std

    # ======================================
    # STATS ROBUSTOS
    # ======================================

    spread = np.log(s1) - np.log(s2)

    corr = s1.corr(s2)

    try:
        adf_p = adfuller(spread.dropna())[1]
    except:
        adf_p = np.nan

    try:
        coint_p = coint(np.log(s1), np.log(s2))[1]
    except:
        coint_p = np.nan

    half_life = calculate_half_life(spread)

    # ======================================
    # BACKTEST
    # ======================================

    signals = []

    i = 1

    while i < len(ratio) - window_days:

        r = ratio.iloc[i]
        r_prev = ratio.iloc[i - 1]

        signal = None
        level = None

        # cruce de bandas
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

        entry_date = ratio.index[i]

        p1_start = s1.iloc[i]
        p2_start = s2.iloc[i]

        best_return = -999
        days_to_target = None

        for j in range(i + 1, i + window_days):

            p1 = s1.iloc[j]
            p2 = s2.iloc[j]

            ret1 = p1 / p1_start - 1
            ret2 = p2 / p2_start - 1

            if signal == "SHORT":
                pair_return = -ret1 + ret2
            else:
                pair_return = ret1 - ret2

            if pair_return > best_return:
                best_return = pair_return

            if pair_return >= target_return and days_to_target is None:
                days_to_target = j - i

        success = best_return >= target_return

        signals.append({
            "entry": entry_date,
            "signal": signal,
            "level": level,
            "max_return_30d": best_return,
            "days_to_target": days_to_target,
            "success": success
        })

        # evita duplicaciones
        i += window_days

    if len(signals) == 0:
        return None, None

    signals_df = pd.DataFrame(signals)

    if len(signals_df) < min_signals:
        return None, signals_df

    winrate = signals_df["success"].mean()
    avg_return = signals_df["max_return_30d"].mean()
    avg_days = signals_df["days_to_target"].mean()

    # ======================================
    # SEÑAL ACTUAL
    # ======================================

    ratio_now = ratio.iloc[-1]

    if ratio_now >= upper2:
        current_signal = "SHORT 2σ"
    elif ratio_now <= lower2:
        current_signal = "LONG 2σ"
    elif ratio_now >= upper1:
        current_signal = "SHORT 1σ"
    elif ratio_now <= lower1:
        current_signal = "LONG 1σ"
    else:
        current_signal = "SIN SEÑAL"

    # ======================================
    # SCORE
    # ======================================

    adf_penalty = 1 / (1 + adf_p) if pd.notna(adf_p) else 0.5
    coint_penalty = 1 / (1 + coint_p) if pd.notna(coint_p) else 0.5
    hl_penalty = 1 / (1 + half_life / 50) if np.isfinite(half_life) else 0.1

    score = (
        winrate
        * max(avg_return, 0)
        * abs(corr)
        * adf_penalty
        * coint_penalty
        * hl_penalty
    )

    result = {
        "pair": f"{ticker1}/{ticker2}",
        "ticker1": ticker1,
        "ticker2": ticker2,
        "signals": len(signals_df),
        "winrate_5pct_30d": winrate,
        "avg_return_30d": avg_return,
        "avg_days_to_target": avg_days,
        "corr": corr,
        "adf_p": adf_p,
        "coint_p": coint_p,
        "half_life": half_life,
        "ratio_now": ratio_now,
        "median": median,
        "+1σ": upper1,
        "-1σ": lower1,
        "+2σ": upper2,
        "-2σ": lower2,
        "current_signal": current_signal,
        "score": score
    }

    return result, signals_df


# ==========================================
# CORRER SCREENER POR SECTOR
# ==========================================

all_results = []
all_signals = {}

print("\nAnalizando pares por sector...\n")

for sector, group_tickers in sector_groups.items():

    valid_tickers = [t for t in group_tickers if t in data.columns]

    print(f"Sector: {sector}")
    print("Tickers:", valid_tickers)

    pairs = list(itertools.combinations(valid_tickers, 2))

    for t1, t2 in pairs:

        result, signals_df = analyze_pair(t1, t2, data)

        if signals_df is not None:
            all_signals[f"{t1}/{t2}"] = signals_df

        if result is not None:
            result["sector"] = sector
            all_results.append(result)

    print("Pares analizados:", len(pairs))
    print("----------------------")


# ==========================================
# RESULTADOS
# ==========================================

df = pd.DataFrame(all_results)

if len(df) == 0:

    print("\n❌ No se encontraron pares con suficientes señales.")

else:

    df = df.sort_values("score", ascending=False)

    pd.set_option("display.max_columns", None)
    pd.set_option("display.width", 200)

    print("\n🔥 TOP PARES POR SCORE")
    print(
        df[[
            "sector",
            "pair",
            "signals",
            "winrate_5pct_30d",
            "avg_return_30d",
            "avg_days_to_target",
            "corr",
            "adf_p",
            "coint_p",
            "half_life",
            "current_signal",
            "score"
        ]].head(20)
    )

    print("\n📊 TOP PARES POR WINRATE >= 5% EN 30 DÍAS")
    print(
        df.sort_values("winrate_5pct_30d", ascending=False)[[
            "sector",
            "pair",
            "signals",
            "winrate_5pct_30d",
            "avg_return_30d",
            "corr",
            "current_signal",
            "score"
        ]].head(20)
    )

    print("\n🚨 SEÑALES ACTUALES")
    current = df[df["current_signal"] != "SIN SEÑAL"].sort_values("score", ascending=False)

    if len(current) == 0:
        print("No hay señales actuales en ±1σ o ±2σ.")
    else:
        print(
            current[[
                "sector",
                "pair",
                "current_signal",
                "winrate_5pct_30d",
                "avg_return_30d",
                "corr",
                "adf_p",
                "coint_p",
                "half_life",
                "score"
            ]]
        )


# ==========================================
# INTERPRETACIÓN AUTOMÁTICA
# ==========================================

print("\nINTERPRETACIÓN")
print("----------------------")

if len(df) == 0:

    print("No hubo pares suficientes. Podés bajar min_signals de 3 a 2 o ampliar el período histórico.")

else:

    best = df.iloc[0]

    print(f"Mejor par por score: {best['pair']} ({best['sector']})")

    print(f"Winrate de alcanzar +5% en 30 días: {round(best['winrate_5pct_30d'] * 100, 2)}%")
    print(f"Retorno promedio máximo a 30 días: {round(best['avg_return_30d'] * 100, 2)}%")
    print(f"Correlación: {round(best['corr'], 3)}")
    print(f"ADF p-value: {round(best['adf_p'], 4)}")
    print(f"Cointegración p-value: {round(best['coint_p'], 4)}")

    if np.isfinite(best["half_life"]):
        print(f"Half-life estimado: {round(best['half_life'], 1)} días")
    else:
        print("Half-life estimado: infinito / no mean reverting")

    print("\nLectura:")

    if best["winrate_5pct_30d"] >= 0.7:
        print("🔥 Históricamente el par tuvo buena capacidad de generar +5% en 30 días.")
    elif best["winrate_5pct_30d"] >= 0.5:
        print("⚠️ El par es aceptable, pero no sobresaliente.")
    else:
        print("❌ El par no parece suficientemente consistente.")

    if best["adf_p"] < 0.05 and best["coint_p"] < 0.05:
        print("✔ Además, el par tiene respaldo estadístico fuerte.")
    elif best["adf_p"] < 0.10 or best["coint_p"] < 0.10:
        print("⚠️ Tiene algo de respaldo estadístico, pero no perfecto.")
    else:
        print("⚠️ El resultado parece más táctico que estadísticamente robusto.")

    if best["current_signal"] != "SIN SEÑAL":
        print(f"🚨 Actualmente tiene señal: {best['current_signal']}")
    else:
        print("Actualmente no tiene señal activa.")
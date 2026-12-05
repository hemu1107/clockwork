"""
Clockwork data ingest.

Pulls the NYC-20 universe from yfinance ONCE, scores the Value Clock and the
Price Clock for each stock, and writes everything to MongoDB:
  - stocks     : one document per ticker (scores, signals, phases, gap)
  - mandate    : the fund's rules (seeded once, owner from OWNER_NAME)
  - portfolio  : seed holdings (seeded once)
Also writes data/snapshot.json as an offline fallback.

Run:
  pip install -r scripts/requirements.txt
  python scripts/ingest.py            # needs MONGODB_URI in .env (or env)
  python scripts/ingest.py --reseed   # also resets mandate, portfolio, proposals, ledger
"""

import json
import math
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd
import yfinance as yf

try:
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[1] / ".env.local")
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
except ImportError:
    pass

UNIVERSE = [
    "JPM", "MS", "GS", "BLK", "MCO", "SPGI", "MSCI", "PFE", "VZ", "CL",
    "EL", "TPR", "RL", "TTWO", "DDOG", "ETSY", "PTON", "OSCR", "LMND", "MDB",
]

PHASE_NAMES = {1: "Break", 2: "Value emerging", 3: "Growth", 4: "Euphoria"}


# ----------------------------------------------------------------- helpers
def _row(df: pd.DataFrame, *names):
    """Return the first matching row (newest column first) as a list of floats."""
    if df is None or df.empty:
        return None
    for n in names:
        if n in df.index:
            vals = [float(v) for v in df.loc[n].tolist() if v is not None and not pd.isna(v)]
            return vals or None
    return None


def _fmt_pct(x):
    return "n/a" if x is None else f"{x * 100:.1f}%"


def _clean(o):
    """Make the document JSON/Mongo safe (no NaN, no numpy types)."""
    if isinstance(o, dict):
        return {k: _clean(v) for k, v in o.items()}
    if isinstance(o, list):
        return [_clean(v) for v in o]
    if isinstance(o, float):
        return None if math.isnan(o) or math.isinf(o) else round(o, 4)
    if hasattr(o, "item"):
        return _clean(o.item())
    return o


# ------------------------------------------------------------ value clock
def value_clock(t: yf.Ticker):
    signals = []

    fin, bs, cf, qfin = t.financials, t.balance_sheet, t.cashflow, t.quarterly_financials

    # 1. ROE rising over ~3 years
    ni = _row(fin, "Net Income", "Net Income Common Stockholders")
    eq = _row(bs, "Stockholders Equity", "Common Stock Equity")
    if ni and eq and len(ni) >= 3 and len(eq) >= 3:
        roe_new, roe_old = ni[0] / eq[0], ni[2] / eq[2]
        signals.append({"key": "roe_trend", "label": "Return on equity rising (3y)",
                        "pass": roe_new > roe_old,
                        "value": f"{_fmt_pct(roe_old)} → {_fmt_pct(roe_new)}"})
    else:
        signals.append({"key": "roe_trend", "label": "Return on equity rising (3y)", "pass": None, "value": "n/a"})

    # 2. Operating margin flat or rising over the last 3 quarters
    oi = _row(qfin, "Operating Income")
    rev = _row(qfin, "Total Revenue")
    if oi and rev and len(oi) >= 3 and len(rev) >= 3 and rev[0] and rev[2]:
        m_new, m_old = oi[0] / rev[0], oi[2] / rev[2]
        signals.append({"key": "margin_trend", "label": "Operating margin flat or rising (3q)",
                        "pass": m_new >= m_old - 0.005,
                        "value": f"{_fmt_pct(m_old)} → {_fmt_pct(m_new)}"})
    else:
        signals.append({"key": "margin_trend", "label": "Operating margin flat or rising (3q)", "pass": None, "value": "n/a"})

    # 3. Free cash flow positive
    fcf = _row(cf, "Free Cash Flow")
    if fcf:
        signals.append({"key": "fcf", "label": "Free cash flow positive",
                        "pass": fcf[0] > 0, "value": f"${fcf[0] / 1e9:.2f}B"})
    else:
        signals.append({"key": "fcf", "label": "Free cash flow positive", "pass": None, "value": "n/a"})

    # 4. Debt falling year on year
    debt = _row(bs, "Total Debt")
    if debt and len(debt) >= 2:
        signals.append({"key": "debt_trend", "label": "Debt falling (YoY)",
                        "pass": debt[0] < debt[1],
                        "value": f"${debt[1] / 1e9:.1f}B → ${debt[0] / 1e9:.1f}B"})
    else:
        signals.append({"key": "debt_trend", "label": "Debt falling (YoY)", "pass": None, "value": "n/a"})

    # 5. Cash conversion: operating cash flow / EBITDA > 0.75
    ocf = _row(cf, "Operating Cash Flow")
    ebitda = _row(fin, "EBITDA", "Normalized EBITDA")
    if ocf and ebitda and ebitda[0]:
        cc = ocf[0] / ebitda[0]
        signals.append({"key": "cash_conversion", "label": "Cash conversion > 0.75",
                        "pass": cc > 0.75, "value": f"{cc:.2f}"})
    else:
        signals.append({"key": "cash_conversion", "label": "Cash conversion > 0.75", "pass": None, "value": "n/a"})

    scored = [s for s in signals if s["pass"] is not None]
    passed = sum(1 for s in scored if s["pass"])
    ratio = passed / len(scored) if scored else 0.0
    score = round(ratio * 5, 1)

    if ratio < 0.35:
        phase = 1
    elif ratio < 0.6:
        phase = 2
    elif ratio < 0.85:
        phase = 3
    else:
        phase = 4

    return {"phase": phase, "phaseName": PHASE_NAMES[phase], "score": score,
            "signalsAvailable": len(scored), "signals": signals}


# ------------------------------------------------------------ price clock
def price_clock(t: yf.Ticker, info: dict):
    h5 = t.history(period="5y", auto_adjust=True)
    if h5.empty:
        return None, None, None
    close = h5["Close"]
    price = float(close.iloc[-1])
    prev = float(close.iloc[-2]) if len(close) > 1 else price

    last_year = close[close.index >= close.index[-1] - pd.Timedelta(days=365)]
    high52 = float(last_year.max())
    drawdown = (high52 - price) / high52 if high52 else 0.0
    ma200 = float(close.tail(200).mean())
    lo5, hi5 = float(close.min()), float(close.max())
    range_pos = (price - lo5) / (hi5 - lo5) if hi5 > lo5 else 0.5
    ret_3m = price / float(close.iloc[-63]) - 1 if len(close) > 63 else 0.0
    inst = info.get("heldPercentInstitutions")

    signals = [
        {"key": "drawdown", "label": "Distance from 52-week high", "pass": drawdown < 0.2,
         "value": f"-{drawdown * 100:.1f}%"},
        {"key": "ma200", "label": "Above 200-day average", "pass": price > ma200,
         "value": f"${price:.2f} vs ${ma200:.2f}"},
        {"key": "range5y", "label": "Position in 5-year range", "pass": range_pos > 0.5,
         "value": f"{range_pos * 100:.0f}th pct"},
        {"key": "inst", "label": "Institutional ownership",
         "pass": None if inst is None else inst > 0.6,
         "value": _fmt_pct(inst)},
        {"key": "ret3m", "label": "3-month return", "pass": ret_3m > 0, "value": f"{ret_3m * 100:+.1f}%"},
    ]

    if price < ma200 and drawdown > 0.25 and ret_3m < 0:
        phase = 1
    elif price < ma200 or range_pos < 0.4:
        phase = 2
    elif drawdown < 0.05 and range_pos > 0.85:
        phase = 4
    else:
        phase = 3

    pc = {"phase": phase, "phaseName": PHASE_NAMES[phase], "signals": signals,
          "drawdownPct": round(drawdown * 100, 2), "ma200": ma200, "high52": high52,
          "rangePos": range_pos}
    return pc, price, (price / prev - 1) * 100


# ------------------------------------------------------------------ main
def build_stock(symbol: str):
    t = yf.Ticker(symbol)
    info = t.info or {}
    pc, price, chg = price_clock(t, info)
    if pc is None:
        raise RuntimeError("no price history")
    vc = value_clock(t)

    if vc["phase"] > pc["phase"]:
        gap = "value_ahead"
    elif vc["phase"] == pc["phase"]:
        gap = "aligned"
    else:
        gap = "price_ahead"

    return {
        "ticker": symbol,
        "name": info.get("longName") or info.get("shortName") or symbol,
        "sector": info.get("sector") or "Other",
        "industry": info.get("industry"),
        "marketCap": info.get("marketCap"),
        "price": price,
        "change1d": chg,
        "valueClock": vc,
        "priceClock": pc,
        "gap": gap,
        "news": [],
        "updatedAt": datetime.now(timezone.utc).isoformat(),
    }


def seed_docs(stocks_by_ticker: dict):
    owner = os.getenv("OWNER_NAME", "Portfolio Manager")
    now = datetime.now(timezone.utc).isoformat()
    mandate = {
        "_id": "default",
        "owner": owner,
        "coreAllocationPct": [50, 70],
        "satelliteAllocationPct": [20, 50],
        "maxPositionPct": 15,
        "maxSectorPct": 40,
        "reviewDrawdownPct": 15,
        "autoExitDrawdownPct": 30,
        "maxDebtToEbitda": 2.0,
        "vetoKeywords": ["auditor resign", "restatement", "sec investigation", "fraud",
                         "accounting irregular", "going concern"],
        "preApprovedAutoActions": ["exit_on_drawdown", "trim_over_max_position"],
        "approvedBy": owner,
        "approvedAt": now,
    }
    seed = [("JPM", "core", 14), ("SPGI", "core", 12), ("MCO", "core", 10),
            ("CL", "core", 9), ("PTON", "satellite", 6)]
    holdings = []
    for tk, bucket, w in seed:
        s = stocks_by_ticker.get(tk)
        if not s:
            continue
        holdings.append({"ticker": tk, "bucket": bucket, "weightPct": w,
                         "costBasis": s["price"], "peakPrice": s["price"], "price": s["price"],
                         "sector": s["sector"], "openedAt": now})
    portfolio = {"_id": "default", "cashPct": 100 - sum(h["weightPct"] for h in holdings),
                 "holdings": holdings, "updatedAt": now}
    return mandate, portfolio


def main():
    reseed = "--reseed" in sys.argv
    stocks, failed = [], []
    for sym in UNIVERSE:
        try:
            doc = _clean(build_stock(sym))
            stocks.append(doc)
            print(f"✓ {sym:5s} value P{doc['valueClock']['phase']} price P{doc['priceClock']['phase']} {doc['gap']}")
        except Exception as e:  # keep going: one bad ticker must not kill the run
            failed.append(sym)
            print(f"✗ {sym}: {e}")

    by_ticker = {s["ticker"]: s for s in stocks}
    mandate, portfolio = seed_docs(by_ticker)

    out = Path(__file__).resolve().parents[1] / "data"
    out.mkdir(exist_ok=True)
    (out / "snapshot.json").write_text(json.dumps(
        {"stocks": stocks, "mandate": mandate, "portfolio": portfolio}, indent=2))
    print(f"\nWrote data/snapshot.json ({len(stocks)} stocks, failed: {failed or 'none'})")

    uri = os.getenv("MONGODB_URI")
    if not uri:
        print("MONGODB_URI not set: skipped MongoDB write.")
        return
    from pymongo import MongoClient

    db = MongoClient(uri)[os.getenv("MONGODB_DB", "clockwork")]
    for s in stocks:
        existing = db.stocks.find_one({"ticker": s["ticker"]}, {"news": 1})
        if existing and existing.get("news"):
            s["news"] = existing["news"]  # keep fetched news on re-ingest
        db.stocks.replace_one({"ticker": s["ticker"]}, s, upsert=True)
    if reseed or db.mandate.count_documents({}) == 0:
        db.mandate.replace_one({"_id": "default"}, mandate, upsert=True)
    if reseed or db.portfolio.count_documents({}) == 0:
        db.portfolio.replace_one({"_id": "default"}, portfolio, upsert=True)
    if reseed:
        db.proposals.delete_many({})
        db.ledger.delete_many({})
    print("Wrote MongoDB: stocks" + (", mandate, portfolio (reseeded)" if reseed else ""))


if __name__ == "__main__":
    main()

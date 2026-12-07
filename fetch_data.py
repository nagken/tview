"""Fetch OHLCV for every symbol in symbols.json and write site/data/*.json + manifest."""
from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path

import yfinance as yf
import pandas as pd

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "site" / "data"


def fetch(symbol: str, period: str, interval: str) -> dict | None:
    df = yf.download(symbol, period=period, interval=interval,
                     auto_adjust=True, progress=False)
    if df is None or df.empty:
        print(f"  !! no data for {symbol}")
        return None
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    df = df[["Open", "High", "Low", "Close", "Volume"]].dropna()
    return {
        "symbol": symbol,
        "interval": interval,
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "dates": [d.strftime("%Y-%m-%d") for d in df.index],
        "open": [round(float(v), 4) for v in df["Open"]],
        "high": [round(float(v), 4) for v in df["High"]],
        "low": [round(float(v), 4) for v in df["Low"]],
        "close": [round(float(v), 4) for v in df["Close"]],
        "volume": [int(v) for v in df["Volume"]],
    }


def main() -> None:
    cfg = json.loads((ROOT / "symbols.json").read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    done = []
    for sym in cfg["symbols"]:
        print(f"fetching {sym} ...")
        data = fetch(sym, cfg.get("period", "5y"), cfg.get("interval", "1d"))
        if data:
            (OUT / f"{sym}.json").write_text(json.dumps(data, separators=(",", ":")))
            done.append(sym)
        time.sleep(1)  # be polite to Yahoo
    manifest = {
        "symbols": done,
        "interval": cfg.get("interval", "1d"),
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"wrote {len(done)} symbols -> {OUT}")


if __name__ == "__main__":
    main()

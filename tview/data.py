"""Price data layer: yfinance download with local parquet cache."""
from __future__ import annotations

from pathlib import Path

import pandas as pd
import yfinance as yf

CACHE_DIR = Path(__file__).resolve().parent.parent / "data"


def get_prices(symbol: str, period: str = "2y", interval: str = "1d",
               refresh: bool = False) -> pd.DataFrame:
    """Return OHLCV DataFrame indexed by date, cached as parquet."""
    CACHE_DIR.mkdir(exist_ok=True)
    safe = symbol.replace("/", "-").upper()
    cache = CACHE_DIR / f"{safe}_{period}_{interval}.parquet"
    if cache.exists() and not refresh:
        return pd.read_parquet(cache)

    df = yf.download(symbol, period=period, interval=interval,
                     auto_adjust=True, progress=False)
    if df is None or df.empty:
        raise ValueError(f"No data returned for {symbol!r}")
    # yfinance >=0.2.40 returns MultiIndex columns even for one ticker
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    df = df[["Open", "High", "Low", "Close", "Volume"]].dropna()
    df.index.name = "Date"
    try:
        df.to_parquet(cache)
    except ImportError:
        pass  # no pyarrow installed; just skip caching
    return df

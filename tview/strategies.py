"""Strategy framework: each strategy emits target position (0/1) plus a reason per signal change."""
from __future__ import annotations

import numpy as np
import pandas as pd


class Strategy:
    """Base class. Subclass and implement signals()."""

    name = "base"
    params: dict = {}

    def __init__(self, **kwargs):
        self.params = {**self.params, **kwargs}

    def signals(self, df: pd.DataFrame) -> pd.DataFrame:
        """Return DataFrame with columns: position (0/1), reason (str, set on changes)."""
        raise NotImplementedError

    def describe(self) -> str:
        p = ", ".join(f"{k}={v}" for k, v in self.params.items())
        return f"{self.name}({p})"


class SmaCross(Strategy):
    name = "SMA Cross"
    params = {"fast": 20, "slow": 50}

    def signals(self, df: pd.DataFrame) -> pd.DataFrame:
        fast, slow = self.params["fast"], self.params["slow"]
        f = df["Close"].rolling(fast).mean()
        s = df["Close"].rolling(slow).mean()
        pos = (f > s).astype(int)
        out = pd.DataFrame(index=df.index)
        out["position"] = pos
        out["fast_sma"], out["slow_sma"] = f, s
        chg = pos.diff().fillna(0)
        out["reason"] = ""
        out.loc[chg > 0, "reason"] = f"SMA{fast} crossed above SMA{slow}"
        out.loc[chg < 0, "reason"] = f"SMA{fast} crossed below SMA{slow}"
        return out


class RsiMeanRevert(Strategy):
    name = "RSI Mean Reversion"
    params = {"period": 14, "buy_below": 30, "sell_above": 55}

    def signals(self, df: pd.DataFrame) -> pd.DataFrame:
        n = self.params["period"]
        delta = df["Close"].diff()
        up = delta.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean()
        dn = (-delta.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
        rsi = 100 - 100 / (1 + up / dn.replace(0, np.nan))
        out = pd.DataFrame(index=df.index)
        out["rsi"] = rsi
        pos = pd.Series(np.nan, index=df.index)
        pos[rsi < self.params["buy_below"]] = 1
        pos[rsi > self.params["sell_above"]] = 0
        pos = pos.ffill().fillna(0).astype(int)
        out["position"] = pos
        chg = pos.diff().fillna(0)
        out["reason"] = ""
        out.loc[chg > 0, "reason"] = f"RSI dipped below {self.params['buy_below']} (oversold)"
        out.loc[chg < 0, "reason"] = f"RSI rose above {self.params['sell_above']} (recovered)"
        return out


class Breakout(Strategy):
    name = "Donchian Breakout"
    params = {"entry": 55, "exit": 20}

    def signals(self, df: pd.DataFrame) -> pd.DataFrame:
        e, x = self.params["entry"], self.params["exit"]
        hi = df["High"].rolling(e).max().shift(1)
        lo = df["Low"].rolling(x).min().shift(1)
        out = pd.DataFrame(index=df.index)
        out["entry_level"], out["exit_level"] = hi, lo
        pos = pd.Series(np.nan, index=df.index)
        pos[df["Close"] > hi] = 1
        pos[df["Close"] < lo] = 0
        pos = pos.ffill().fillna(0).astype(int)
        out["position"] = pos
        chg = pos.diff().fillna(0)
        out["reason"] = ""
        out.loc[chg > 0, "reason"] = f"Close broke above {e}-bar high"
        out.loc[chg < 0, "reason"] = f"Close fell below {x}-bar low"
        return out


STRATEGIES = {
    "SMA Cross": SmaCross,
    "RSI Mean Reversion": RsiMeanRevert,
    "Donchian Breakout": Breakout,
}

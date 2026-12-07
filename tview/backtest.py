"""Event-style backtester: next-bar-open fills, commission + slippage, trade-by-trade log."""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
import pandas as pd


@dataclass
class Trade:
    entry_date: pd.Timestamp
    entry_price: float
    entry_reason: str
    shares: float
    exit_date: pd.Timestamp | None = None
    exit_price: float | None = None
    exit_reason: str = ""
    fees: float = 0.0

    @property
    def gross_pnl(self) -> float:
        if self.exit_price is None:
            return 0.0
        return (self.exit_price - self.entry_price) * self.shares

    @property
    def net_pnl(self) -> float:
        return self.gross_pnl - self.fees

    @property
    def ret_pct(self) -> float:
        if self.exit_price is None:
            return 0.0
        cost = self.entry_price * self.shares + self.fees
        return self.net_pnl / cost * 100 if cost else 0.0


@dataclass
class Result:
    equity: pd.Series
    trades: list[Trade]
    initial_cash: float
    stats: dict = field(default_factory=dict)

    def trades_df(self) -> pd.DataFrame:
        rows = []
        for i, t in enumerate(self.trades, 1):
            rows.append({
                "#": i,
                "entry_date": t.entry_date,
                "entry_price": round(t.entry_price, 4),
                "entry_reason": t.entry_reason,
                "exit_date": t.exit_date,
                "exit_price": round(t.exit_price, 4) if t.exit_price else None,
                "exit_reason": t.exit_reason or ("open" if t.exit_price is None else ""),
                "shares": round(t.shares, 4),
                "fees": round(t.fees, 2),
                "gross_pnl": round(t.gross_pnl, 2),
                "net_pnl": round(t.net_pnl, 2),
                "return_%": round(t.ret_pct, 2),
            })
        return pd.DataFrame(rows)


def run_backtest(df: pd.DataFrame, sig: pd.DataFrame, initial_cash: float = 10_000,
                 commission_pct: float = 0.001, slippage_pct: float = 0.0005) -> Result:
    """Long-only backtest. Signal on bar t -> fill at open of bar t+1."""
    pos = sig["position"].reindex(df.index).fillna(0).astype(int)
    reason = sig["reason"].reindex(df.index).fillna("")

    cash = initial_cash
    shares = 0.0
    trades: list[Trade] = []
    open_trade: Trade | None = None
    equity = np.zeros(len(df))
    opens = df["Open"].to_numpy()
    closes = df["Close"].to_numpy()
    fee_rate = commission_pct + slippage_pct

    pending: tuple[int, str] | None = None  # (target_pos, reason) to execute at next open
    prev_pos = 0

    for i in range(len(df)):
        if pending is not None:
            target, why = pending
            px = opens[i]
            if target == 1 and shares == 0:
                fill = px * (1 + slippage_pct)
                qty = cash / (fill * (1 + commission_pct))
                fee = fill * qty * commission_pct
                cash -= fill * qty + fee
                shares = qty
                open_trade = Trade(df.index[i], fill, why, qty, fees=fee)
            elif target == 0 and shares > 0:
                fill = px * (1 - slippage_pct)
                fee = fill * shares * commission_pct
                cash += fill * shares - fee
                if open_trade:
                    open_trade.exit_date = df.index[i]
                    open_trade.exit_price = fill
                    open_trade.exit_reason = why
                    open_trade.fees += fee
                    trades.append(open_trade)
                    open_trade = None
                shares = 0.0
            pending = None

        if pos.iloc[i] != prev_pos and i + 1 < len(df):
            pending = (int(pos.iloc[i]), reason.iloc[i] or "signal change")
        prev_pos = int(pos.iloc[i])

        equity[i] = cash + shares * closes[i]

    if open_trade:  # mark-to-market the open position
        trades.append(open_trade)

    eq = pd.Series(equity, index=df.index, name="equity")
    res = Result(equity=eq, trades=trades, initial_cash=initial_cash)
    res.stats = compute_stats(eq, trades, initial_cash, df, fee_rate)
    return res


def compute_stats(eq: pd.Series, trades: list[Trade], initial_cash: float,
                  df: pd.DataFrame, fee_rate: float) -> dict:
    ret = eq.pct_change().dropna()
    total_ret = eq.iloc[-1] / initial_cash - 1
    years = max((df.index[-1] - df.index[0]).days / 365.25, 1e-9)
    cagr = (eq.iloc[-1] / initial_cash) ** (1 / years) - 1
    dd = eq / eq.cummax() - 1
    closed = [t for t in trades if t.exit_price is not None]
    wins = [t for t in closed if t.net_pnl > 0]
    bh = df["Close"].iloc[-1] / df["Close"].iloc[0] - 1
    return {
        "Total Return %": round(total_ret * 100, 2),
        "Buy & Hold %": round(bh * 100, 2),
        "CAGR %": round(cagr * 100, 2),
        "Max Drawdown %": round(dd.min() * 100, 2),
        "Sharpe (daily)": round(ret.mean() / ret.std() * np.sqrt(252), 2) if ret.std() else 0.0,
        "Trades": len(closed),
        "Win Rate %": round(len(wins) / len(closed) * 100, 1) if closed else 0.0,
        "Avg Trade %": round(np.mean([t.ret_pct for t in closed]), 2) if closed else 0.0,
        "Total Fees": round(sum(t.fees for t in trades), 2),
        "Final Equity": round(eq.iloc[-1], 2),
    }

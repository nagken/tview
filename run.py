"""CLI backtest: python run.py AAPL --strategy "SMA Cross" --period 2y"""
from __future__ import annotations

import argparse

from tview.backtest import run_backtest
from tview.data import get_prices
from tview.strategies import STRATEGIES


def main() -> None:
    ap = argparse.ArgumentParser(description="Tview backtest CLI")
    ap.add_argument("symbol")
    ap.add_argument("--strategy", default="SMA Cross", choices=list(STRATEGIES))
    ap.add_argument("--period", default="2y")
    ap.add_argument("--interval", default="1d")
    ap.add_argument("--cash", type=float, default=10_000)
    ap.add_argument("--commission", type=float, default=0.001)
    ap.add_argument("--slippage", type=float, default=0.0005)
    args = ap.parse_args()

    df = get_prices(args.symbol, period=args.period, interval=args.interval)
    strat = STRATEGIES[args.strategy]()
    res = run_backtest(df, strat.signals(df), initial_cash=args.cash,
                       commission_pct=args.commission, slippage_pct=args.slippage)

    print(f"\n{args.symbol} | {strat.describe()} | {args.period}/{args.interval}\n")
    for k, v in res.stats.items():
        print(f"  {k:<18} {v}")
    trades = res.trades_df()
    if not trades.empty:
        print("\nTrades:")
        print(trades.to_string(index=False))


if __name__ == "__main__":
    main()

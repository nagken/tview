"""Tview - local trading desk dashboard. Run: streamlit run app.py"""
from __future__ import annotations

import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from tview.backtest import run_backtest
from tview.data import get_prices
from tview.strategies import STRATEGIES

st.set_page_config(page_title="Tview - Trading Desk", layout="wide")
st.title("Tview - Local Trading Desk")

# ---------------- sidebar ----------------
with st.sidebar:
    st.header("Setup")
    symbol = st.text_input("Ticker", "AAPL").strip().upper()
    period = st.selectbox("History", ["1y", "2y", "5y", "10y", "max"], index=1)
    interval = st.selectbox("Interval", ["1d", "1h", "1wk"], index=0)

    strat_name = st.selectbox("Strategy", list(STRATEGIES))
    cls = STRATEGIES[strat_name]
    params = {}
    for key, default in cls.params.items():
        params[key] = st.number_input(key, value=default, step=1)

    st.header("Costs")
    cash = st.number_input("Initial cash $", value=10_000, step=1000)
    commission = st.number_input("Commission %", value=0.10, step=0.01, format="%.3f") / 100
    slippage = st.number_input("Slippage %", value=0.05, step=0.01, format="%.3f") / 100
    refresh = st.button("Refresh data")

# ---------------- run ----------------
try:
    df = get_prices(symbol, period=period, interval=interval, refresh=refresh)
except Exception as e:
    st.error(f"Data error for {symbol}: {e}")
    st.stop()

strategy = cls(**{k: int(v) for k, v in params.items()})
sig = strategy.signals(df)
res = run_backtest(df, sig, initial_cash=cash,
                   commission_pct=commission, slippage_pct=slippage)
trades = res.trades_df()

# ---------------- stats row ----------------
cols = st.columns(5)
items = list(res.stats.items())
for i, (k, v) in enumerate(items):
    cols[i % 5].metric(k, v)

# ---------------- price chart ----------------
fig = go.Figure()
fig.add_trace(go.Candlestick(
    x=df.index, open=df["Open"], high=df["High"], low=df["Low"], close=df["Close"],
    name=symbol, increasing_line_color="#26a69a", decreasing_line_color="#ef5350"))

for col, color in [("fast_sma", "#42a5f5"), ("slow_sma", "#ffb74d"),
                   ("entry_level", "#42a5f5"), ("exit_level", "#ffb74d")]:
    if col in sig.columns:
        fig.add_trace(go.Scatter(x=sig.index, y=sig[col], name=col,
                                 line=dict(width=1, color=color)))

if not trades.empty:
    fig.add_trace(go.Scatter(
        x=trades["entry_date"], y=trades["entry_price"], mode="markers",
        marker=dict(symbol="triangle-up", size=12, color="#00e676"),
        name="Entry", text=trades["entry_reason"],
        hovertemplate="Entry %{x|%Y-%m-%d}<br>$%{y:.2f}<br>%{text}<extra></extra>"))
    closed = trades.dropna(subset=["exit_date"])
    fig.add_trace(go.Scatter(
        x=closed["exit_date"], y=closed["exit_price"], mode="markers",
        marker=dict(symbol="triangle-down", size=12, color="#ff1744"),
        name="Exit", text=closed["exit_reason"],
        hovertemplate="Exit %{x|%Y-%m-%d}<br>$%{y:.2f}<br>%{text}<extra></extra>"))

fig.update_layout(height=520, xaxis_rangeslider_visible=False,
                  legend=dict(orientation="h", y=1.02),
                  margin=dict(l=10, r=10, t=30, b=10))
st.plotly_chart(fig, use_container_width=True)

# ---------------- equity curve ----------------
eq_fig = go.Figure()
eq_fig.add_trace(go.Scatter(x=res.equity.index, y=res.equity, name="Strategy",
                            line=dict(color="#26a69a", width=2)))
bh = cash * df["Close"] / df["Close"].iloc[0]
eq_fig.add_trace(go.Scatter(x=bh.index, y=bh, name="Buy & Hold",
                            line=dict(color="#90a4ae", width=1, dash="dot")))
eq_fig.update_layout(height=260, title="Equity curve (net of fees)",
                     legend=dict(orientation="h"), margin=dict(l=10, r=10, t=40, b=10))
st.plotly_chart(eq_fig, use_container_width=True)

# ---------------- trade log ----------------
st.subheader(f"Trade log - {strategy.describe()}")
if trades.empty:
    st.info("No trades generated. Try different parameters or a longer history.")
else:
    sel = st.dataframe(trades, use_container_width=True, hide_index=True,
                       on_select="rerun", selection_mode="single-row")
    rows = sel.selection.rows if sel and sel.selection else []
    if rows:
        t = trades.iloc[rows[0]]
        st.markdown(
            f"**Trade #{t['#']}** — entered **{pd.Timestamp(t['entry_date']):%Y-%m-%d}** "
            f"at **${t['entry_price']}** because *{t['entry_reason']}*. "
            + (f"Exited **{pd.Timestamp(t['exit_date']):%Y-%m-%d}** at **${t['exit_price']}** "
               f"because *{t['exit_reason']}*. " if pd.notna(t["exit_date"]) else "Still open. ")
            + f"Fees **${t['fees']}**, net P&L **${t['net_pnl']}** ({t['return_%']}%).")

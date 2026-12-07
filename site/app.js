/* Tview — client-side strategies, backtester and dashboard. */
"use strict";

// ---------- strategies ----------
// Each returns { position: Int8Array(0/1), reason: string[], overlays: {name:{y,color}} }

const STRATEGIES = {
  "SMA Cross": {
    params: { fast: 20, slow: 50 },
    run(d, p) {
      const f = sma(d.close, p.fast), s = sma(d.close, p.slow);
      const pos = new Int8Array(d.n), reason = new Array(d.n).fill("");
      for (let i = 0; i < d.n; i++) {
        pos[i] = (!isNaN(f[i]) && !isNaN(s[i]) && f[i] > s[i]) ? 1 : 0;
        if (i > 0 && pos[i] !== pos[i - 1])
          reason[i] = pos[i] ? `SMA${p.fast} crossed above SMA${p.slow}`
                             : `SMA${p.fast} crossed below SMA${p.slow}`;
      }
      return { pos, reason, overlays: {
        [`SMA ${p.fast}`]: { y: f, color: "#42a5f5" },
        [`SMA ${p.slow}`]: { y: s, color: "#ffb74d" } } };
    }
  },
  "RSI Mean Reversion": {
    params: { period: 14, buy_below: 30, sell_above: 55 },
    run(d, p) {
      const r = rsi(d.close, p.period);
      const pos = new Int8Array(d.n), reason = new Array(d.n).fill("");
      let state = 0;
      for (let i = 0; i < d.n; i++) {
        if (!isNaN(r[i])) {
          if (r[i] < p.buy_below) state = 1;
          else if (r[i] > p.sell_above) state = 0;
        }
        pos[i] = state;
        if (i > 0 && pos[i] !== pos[i - 1])
          reason[i] = pos[i] ? `RSI dipped below ${p.buy_below} (oversold)`
                             : `RSI rose above ${p.sell_above} (recovered)`;
      }
      return { pos, reason, overlays: {} };
    }
  },
  "Donchian Breakout": {
    params: { entry: 55, exit: 20 },
    run(d, p) {
      const hi = rollMaxShift(d.high, p.entry), lo = rollMinShift(d.low, p.exit);
      const pos = new Int8Array(d.n), reason = new Array(d.n).fill("");
      let state = 0;
      for (let i = 0; i < d.n; i++) {
        if (!isNaN(hi[i]) && d.close[i] > hi[i]) state = 1;
        else if (!isNaN(lo[i]) && d.close[i] < lo[i]) state = 0;
        pos[i] = state;
        if (i > 0 && pos[i] !== pos[i - 1])
          reason[i] = pos[i] ? `Close broke above ${p.entry}-bar high`
                             : `Close fell below ${p.exit}-bar low`;
      }
      return { pos, reason, overlays: {
        "Entry level": { y: hi, color: "#42a5f5" },
        "Exit level": { y: lo, color: "#ffb74d" } } };
    }
  }
};

// ---------- indicators ----------
function sma(a, n) {
  const out = new Float64Array(a.length).fill(NaN);
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i];
    if (i >= n) sum -= a[i - n];
    if (i >= n - 1) out[i] = sum / n;
  }
  return out;
}
function rsi(a, n) {
  const out = new Float64Array(a.length).fill(NaN);
  let up = 0, dn = 0;
  for (let i = 1; i < a.length; i++) {
    const ch = a[i] - a[i - 1];
    const u = Math.max(ch, 0), v = Math.max(-ch, 0);
    if (i === 1) { up = u; dn = v; }
    else { up = (up * (n - 1) + u) / n; dn = (dn * (n - 1) + v) / n; } // Wilder smoothing
    if (i >= n) out[i] = dn === 0 ? 100 : 100 - 100 / (1 + up / dn);
  }
  return out;
}
function rollMaxShift(a, n) {
  const out = new Float64Array(a.length).fill(NaN);
  for (let i = n; i < a.length; i++) {
    let m = -Infinity;
    for (let j = i - n; j < i; j++) m = Math.max(m, a[j]);
    out[i] = m;
  }
  return out;
}
function rollMinShift(a, n) {
  const out = new Float64Array(a.length).fill(NaN);
  for (let i = n; i < a.length; i++) {
    let m = Infinity;
    for (let j = i - n; j < i; j++) m = Math.min(m, a[j]);
    out[i] = m;
  }
  return out;
}

// ---------- backtester (next-bar-open fills, fees) ----------
function backtest(d, sig, cash0, commPct, slipPct) {
  let cash = cash0, shares = 0;
  const trades = [];
  let open = null, pending = null, prev = 0;
  const equity = new Float64Array(d.n);

  for (let i = 0; i < d.n; i++) {
    if (pending) {
      const px = d.open[i];
      if (pending.target === 1 && shares === 0) {
        const fill = px * (1 + slipPct);
        const qty = cash / (fill * (1 + commPct));
        const fee = fill * qty * commPct;
        cash -= fill * qty + fee;
        shares = qty;
        open = { ei: i, entryDate: d.dates[i], entryPrice: fill,
                 entryReason: pending.why, shares: qty, fees: fee };
      } else if (pending.target === 0 && shares > 0) {
        const fill = px * (1 - slipPct);
        const fee = fill * shares * commPct;
        cash += fill * shares - fee;
        if (open) {
          open.xi = i; open.exitDate = d.dates[i]; open.exitPrice = fill;
          open.exitReason = pending.why; open.fees += fee;
          trades.push(open); open = null;
        }
        shares = 0;
      }
      pending = null;
    }
    if (sig.pos[i] !== prev && i + 1 < d.n)
      pending = { target: sig.pos[i], why: sig.reason[i] || "signal change" };
    prev = sig.pos[i];
    equity[i] = cash + shares * d.close[i];
  }
  if (open) trades.push(open); // still open, mark-to-market

  for (const t of trades) {
    const closed = t.exitPrice != null;
    t.grossPnl = closed ? (t.exitPrice - t.entryPrice) * t.shares : 0;
    t.netPnl = t.grossPnl - t.fees;
    const cost = t.entryPrice * t.shares + t.fees;
    t.retPct = closed && cost ? t.netPnl / cost * 100 : 0;
  }
  return { equity, trades, stats: stats(d, equity, trades, cash0) };
}

function stats(d, eq, trades, cash0) {
  const last = eq[d.n - 1];
  const totalRet = last / cash0 - 1;
  const bh = d.close[d.n - 1] / d.close[0] - 1;
  const years = Math.max((new Date(d.dates[d.n - 1]) - new Date(d.dates[0])) / 31557600000, 1e-9);
  const cagr = Math.pow(last / cash0, 1 / years) - 1;
  let peak = -Infinity, maxDD = 0;
  for (let i = 0; i < d.n; i++) {
    peak = Math.max(peak, eq[i]);
    maxDD = Math.min(maxDD, eq[i] / peak - 1);
  }
  const rets = [];
  for (let i = 1; i < d.n; i++) if (eq[i - 1] > 0) rets.push(eq[i] / eq[i - 1] - 1);
  const mean = rets.reduce((a, b) => a + b, 0) / (rets.length || 1);
  const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length || 1));
  const closed = trades.filter(t => t.exitPrice != null);
  const wins = closed.filter(t => t.netPnl > 0);
  return {
    "Total Return": pct(totalRet * 100), "Buy & Hold": pct(bh * 100),
    "CAGR": pct(cagr * 100), "Max Drawdown": pct(maxDD * 100),
    "Sharpe": sd ? (mean / sd * Math.sqrt(252)).toFixed(2) : "0",
    "Trades": String(closed.length),
    "Win Rate": closed.length ? (wins.length / closed.length * 100).toFixed(1) + "%" : "–",
    "Avg Trade": closed.length
      ? pct(closed.reduce((a, t) => a + t.retPct, 0) / closed.length) : "–",
    "Total Fees": "$" + trades.reduce((a, t) => a + t.fees, 0).toFixed(2),
    "Final Equity": "$" + last.toFixed(2),
  };
}
const pct = v => (v >= 0 ? "+" : "") + v.toFixed(2) + "%";

// ---------- UI ----------
const $ = id => document.getElementById(id);
const cache = {};
let cur = null;

async function loadSymbol(sym) {
  if (!cache[sym]) {
    const r = await fetch(`data/${sym}.json`);
    if (!r.ok) throw new Error(`data/${sym}.json ${r.status}`);
    const j = await r.json();
    cache[sym] = { ...j, n: j.dates.length };
  }
  return cache[sym];
}

function buildParams(name) {
  const box = $("params");
  box.innerHTML = "";
  for (const [k, v] of Object.entries(STRATEGIES[name].params)) {
    const lbl = document.createElement("label");
    lbl.textContent = k.replaceAll("_", " ");
    const inp = document.createElement("input");
    inp.type = "number"; inp.value = v; inp.dataset.param = k; inp.step = 1;
    inp.addEventListener("change", render);
    box.append(lbl, inp);
  }
}

function readParams(name) {
  const p = { ...STRATEGIES[name].params };
  for (const inp of $("params").querySelectorAll("input"))
    p[inp.dataset.param] = parseInt(inp.value, 10) || p[inp.dataset.param];
  return p;
}

const plotCfg = { displayModeBar: false, responsive: true };
const dark = {
  paper_bgcolor: "#161b22", plot_bgcolor: "#161b22",
  font: { color: "#d7dde6", size: 12 },
  xaxis: { gridcolor: "#2a3140" }, yaxis: { gridcolor: "#2a3140" },
  margin: { l: 55, r: 15, t: 10, b: 35 },
};

async function render() {
  const sym = $("symbol").value, stratName = $("strategy").value;
  cur = await loadSymbol(sym);
  const p = readParams(stratName);
  const sig = STRATEGIES[stratName].run(cur, p);
  const cash = parseFloat($("cash").value) || 10000;
  const comm = (parseFloat($("commission").value) || 0) / 100;
  const slip = (parseFloat($("slippage").value) || 0) / 100;
  const res = backtest(cur, sig, cash, comm, slip);

  // stats
  $("stats").innerHTML = Object.entries(res.stats).map(([k, v]) => {
    const cls = v.startsWith("+") ? "pos" : v.startsWith("-") ? "neg" : "";
    return `<div class="stat"><div class="k">${k}</div><div class="v ${cls}">${v}</div></div>`;
  }).join("");

  // price chart
  $("chartTitle").textContent = `${sym} · ${stratName} · ${cur.interval}`;
  const traces = [{
    type: "candlestick", x: cur.dates, open: cur.open, high: cur.high,
    low: cur.low, close: cur.close, name: sym,
    increasing: { line: { color: "#26a69a" } }, decreasing: { line: { color: "#ef5350" } },
  }];
  for (const [name, o] of Object.entries(sig.overlays))
    traces.push({ type: "scatter", mode: "lines", x: cur.dates, y: Array.from(o.y),
                  name, line: { width: 1, color: o.color } });
  const ent = res.trades, ext = res.trades.filter(t => t.exitPrice != null);
  traces.push({ type: "scatter", mode: "markers", name: "Entry",
    x: ent.map(t => t.entryDate), y: ent.map(t => t.entryPrice),
    text: ent.map(t => t.entryReason),
    marker: { symbol: "triangle-up", size: 11, color: "#00e676" },
    hovertemplate: "Entry %{x}<br>$%{y:.2f}<br>%{text}<extra></extra>" });
  traces.push({ type: "scatter", mode: "markers", name: "Exit",
    x: ext.map(t => t.exitDate), y: ext.map(t => t.exitPrice),
    text: ext.map(t => t.exitReason),
    marker: { symbol: "triangle-down", size: 11, color: "#ff1744" },
    hovertemplate: "Exit %{x}<br>$%{y:.2f}<br>%{text}<extra></extra>" });
  Plotly.react("priceChart", traces, { ...dark, height: 480,
    xaxis: { ...dark.xaxis, rangeslider: { visible: false } },
    legend: { orientation: "h", y: 1.04 } }, plotCfg);

  // equity chart
  const bhEq = cur.close.map(c => cash * c / cur.close[0]);
  Plotly.react("equityChart", [
    { type: "scatter", mode: "lines", x: cur.dates, y: Array.from(res.equity),
      name: "Strategy", line: { color: "#26a69a", width: 2 } },
    { type: "scatter", mode: "lines", x: cur.dates, y: bhEq,
      name: "Buy & Hold", line: { color: "#90a4ae", width: 1, dash: "dot" } },
  ], { ...dark, height: 240, legend: { orientation: "h" } }, plotCfg);

  // trades table
  $("tradesTitle").textContent = `Trade log — ${res.trades.length} trades`;
  const head = ["#", "Entry", "Entry $", "Exit", "Exit $", "Shares", "Fees $", "Net P&L $", "Return"];
  $("trades").querySelector("thead").innerHTML =
    "<tr>" + head.map(h => `<th>${h}</th>`).join("") + "</tr>";
  const tbody = $("trades").querySelector("tbody");
  tbody.innerHTML = res.trades.map((t, i) => {
    const cls = t.netPnl > 0 ? "pos" : t.netPnl < 0 ? "neg" : "";
    return `<tr data-i="${i}"><td>${i + 1}</td><td>${t.entryDate}</td>
      <td>${t.entryPrice.toFixed(2)}</td><td>${t.exitDate ?? "open"}</td>
      <td>${t.exitPrice ? t.exitPrice.toFixed(2) : "–"}</td>
      <td>${t.shares.toFixed(2)}</td><td>${t.fees.toFixed(2)}</td>
      <td class="${cls}">${t.netPnl.toFixed(2)}</td>
      <td class="${cls}">${t.exitPrice ? t.retPct.toFixed(2) + "%" : "–"}</td></tr>`;
  }).join("");
  $("tradeDetail").style.display = "none";
  tbody.querySelectorAll("tr").forEach(tr => tr.addEventListener("click", () => {
    tbody.querySelectorAll("tr").forEach(r => r.classList.remove("sel"));
    tr.classList.add("sel");
    const t = res.trades[+tr.dataset.i];
    const el = $("tradeDetail");
    el.style.display = "block";
    el.innerHTML = `<b>Trade #${+tr.dataset.i + 1}</b> — entered <b>${t.entryDate}</b> at
      <b>$${t.entryPrice.toFixed(2)}</b> because <em>${t.entryReason}</em>. ` +
      (t.exitPrice != null
        ? `Exited <b>${t.exitDate}</b> at <b>$${t.exitPrice.toFixed(2)}</b>
           because <em>${t.exitReason}</em>. `
        : `Still open. `) +
      `Fees <b>$${t.fees.toFixed(2)}</b>, net P&amp;L
       <b class="${t.netPnl >= 0 ? "pos" : "neg"}">$${t.netPnl.toFixed(2)}</b>
       (${t.retPct.toFixed(2)}%).`;
  }));
}

async function init() {
  try {
    const manifest = await (await fetch("data/manifest.json")).json();
    $("updated").textContent = "data updated " + manifest.updated.slice(0, 16).replace("T", " ") + " UTC";
    $("symbol").innerHTML = manifest.symbols.map(s => `<option>${s}</option>`).join("");
    $("strategy").innerHTML = Object.keys(STRATEGIES).map(s => `<option>${s}</option>`).join("");
    buildParams($("strategy").value);
    $("symbol").addEventListener("change", render);
    $("strategy").addEventListener("change", () => { buildParams($("strategy").value); render(); });
    for (const id of ["cash", "commission", "slippage"])
      $(id).addEventListener("change", render);
    $("status").style.display = "none";
    $("desk").style.display = "block";
    await render();
  } catch (e) {
    $("status").textContent = "Failed to load data: " + e.message +
      " — run fetch_data.py (or the GitHub Action) first.";
  }
}
init();

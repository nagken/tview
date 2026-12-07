// Node smoke test: eval the engine portion of app.js and run a backtest on AAPL.
const fs = require("fs");
const src = fs.readFileSync("site/app.js", "utf8");
const engine = src.split("// ---------- UI ----------")[0];
const { STRATEGIES, backtest } = new Function(
  engine + "\nreturn { STRATEGIES, backtest };")();

const j = JSON.parse(fs.readFileSync("site/data/AAPL.json", "utf8"));
const d = { ...j, n: j.dates.length };

for (const [name, s] of Object.entries(STRATEGIES)) {
  const sig = s.run(d, s.params);
  const res = backtest(d, sig, 10000, 0.001, 0.0005);
  console.log(name, JSON.stringify(res.stats));
  if (!res.trades.every(t => isFinite(t.netPnl))) throw new Error("NaN pnl in " + name);
}
console.log("OK");

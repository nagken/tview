# ES WAR ROOM GEX + Battle Plan levels for /ES  (thinkorswim study)
# Built Fri Dec 18, 2026, 3:37 PM PT from the GEX Desk snapshot.
# GEX source: CBOE delayed chains via the ES WAR ROOM GEX Desk
# (Nasdaq unreachable Dec 17-18; automatic fallback source used).
# Battle Plan lines are the Mon Dec 21, 2026 plan.
# SPX levels are a SPY x10 proxy. Set "basis" = (/ES price - SPX price)
# once, and every GEX line shifts onto your futures chart correctly.
# Battle Plan lines are ES levels already, so basis is NOT added to them.
# Education only, not financial advice.
#
# How to install: Charts > Studies > Edit Studies > Create > paste > OK,
# name it kgngoldie_GEX_BattlePlan, add it to your /ES chart.
# Daily update: edit the input values below (or paste a fresh copy).
#
# Swap-in values if you put this on other charts (set basis = 0):
#   SPY: flip 717.24, callWall 750, putWall 730, maxPain 720
#   QQQ: flip 661.75, callWall 680, putWall 650, maxPain 660
#   (turn showPlan off for SPY/QQQ)

declare upper;

input basis = 0.0;            # /ES minus SPX, e.g. 12.5
input showGEX = yes;
input showPlan = yes;

# ---- GEX (SPX proxy, Dec 18 snapshot: SPY 727.18, net $+3.54bn/1%, long gamma)
input gammaFlip = 7172.4;
input callWall = 7500;
input putWall = 7300;
input maxPain = 7200;

plot Flip = if showGEX then gammaFlip + basis else Double.NaN;
Flip.SetDefaultColor(Color.MAGENTA);
Flip.SetLineWeight(3);
Flip.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot CallWall = if showGEX then callWall + basis else Double.NaN;
CallWall.SetDefaultColor(Color.GREEN);
CallWall.SetLineWeight(2);
CallWall.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot PutWall = if showGEX then putWall + basis else Double.NaN;
PutWall.SetDefaultColor(Color.ORANGE);
PutWall.SetLineWeight(2);
PutWall.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot MaxPain = if showGEX then maxPain + basis else Double.NaN;
MaxPain.SetDefaultColor(Color.CYAN);
MaxPain.SetStyle(Curve.SHORT_DASH);
MaxPain.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

# ---- Battle Plan Mon Dec 21 plan (ES levels, March contract, no basis)
input bearLine = 7135;        # bear case begins below; bulls control above 6958-60
input shelfTop = 7279;        # 7274-79 first support; magnets 7380 / 7435 / 7502 above
input shelfBottom = 7274;
input leanRecover = 7223;     # strongest-hold shelf; flush + recover, do not buy direct
input actionable = 7102;      # first zone to engage personally: flush + recover, no chasing
input defend = 6958;          # 6958-60 critical Failed Breakdown defense; 6923 deep quality below

plot BearLine = if showPlan then bearLine else Double.NaN;
BearLine.SetDefaultColor(Color.RED);
BearLine.SetLineWeight(2);
BearLine.SetStyle(Curve.MEDIUM_DASH);
BearLine.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot ShelfTop = if showPlan then shelfTop else Double.NaN;
ShelfTop.SetDefaultColor(Color.RED);
ShelfTop.SetLineWeight(3);
ShelfTop.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot ShelfBottom = if showPlan then shelfBottom else Double.NaN;
ShelfBottom.SetDefaultColor(Color.RED);
ShelfBottom.SetLineWeight(3);
ShelfBottom.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

AddCloud(ShelfTop, ShelfBottom, Color.DARK_RED, Color.DARK_RED);

plot LeanRecover = if showPlan then leanRecover else Double.NaN;
LeanRecover.SetDefaultColor(Color.YELLOW);
LeanRecover.SetStyle(Curve.SHORT_DASH);
LeanRecover.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot Actionable = if showPlan then actionable else Double.NaN;
Actionable.SetDefaultColor(Color.LIME);
Actionable.SetLineWeight(2);
Actionable.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot Defend = if showPlan then defend else Double.NaN;
Defend.SetDefaultColor(Color.LIGHT_GREEN);
Defend.SetStyle(Curve.SHORT_DASH);
Defend.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

# ---- Labels
AddLabel(showGEX, "ES WAR ROOM GEX Dec 18: LONG GAMMA $+3.54bn/1% | flip 7172 + basis | call wall 7500 | put wall 7300 | max pain 7200", Color.MAGENTA);
AddLabel(showPlan, "Battle Plan Dec 21: bulls above 6958-60, bear case below 7135 | first support 7274-79, hold 7223 | engage 7102 flush-recover | magnets 7380 / 7435 / 7502", Color.RED);
AddLabel(yes, "Confluence: long gamma above flip 7172 dampens moves; put wall 7300 sits just above the 7274-79 shelf, call wall 7500 near the 7502 magnet (Dec 18 gamma)", Color.YELLOW);

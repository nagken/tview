# ES WAR ROOM GEX + Battle Plan levels for /ES  (thinkorswim study)
# Built Mon Dec 14, 2026, 3:21 PM PT from the GEX Desk snapshot.
# GEX source: Nasdaq delayed chains via the ES WAR ROOM GEX Desk.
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
#   SPY: flip 723.26, callWall 700, putWall 700, maxPain 723
#   QQQ: flip 651.91, callWall 650, putWall 630, maxPain 660
#   (turn showPlan off for SPY/QQQ)

declare upper;

input basis = 0.0;            # /ES minus SPX, e.g. 12.5
input showGEX = yes;
input showPlan = yes;

# ---- GEX (SPX proxy, Dec 14 snapshot: SPY 697.44, net $-10.43bn/1%, short gamma)
input gammaFlip = 7232.6;
input callWall = 7000;
input putWall = 7000;
input maxPain = 7230;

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

# ---- Battle Plan Tue Dec 15 plan (ES levels, March contract, no basis)
input bearLine = 7380;        # major gateway higher; bears in control below 7274-79
input shelfTop = 7279;
input shelfBottom = 7274;
input leanRecover = 7200;     # first reclaim gate; 7135 shelf on the way
input actionable = 7095;      # first actionable flush, recover 7106
input defend = 7079;          # bulls defend; 7068 failed breakdown must recover 7068 + 7079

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
AddLabel(showGEX, "ES WAR ROOM GEX Dec 14: SHORT GAMMA $-10.43bn/1% | flip 7233 + basis | call wall 7000 | put wall 7000 | max pain 7230", Color.MAGENTA);
AddLabel(showPlan, "Battle Plan Dec 15: bears below 7274-79 | reclaim 7200 | actionable 7095 -> recover 7106 | defend 7079 / 7068", Color.RED);
AddLabel(yes, "Confluence: gamma flip 7233 above the 7200 reclaim gate, under the 7274-79 shelf; walls 7000 under the 7079 defend", Color.YELLOW);

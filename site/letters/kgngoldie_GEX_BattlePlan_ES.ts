# ES WAR ROOM GEX + Battle Plan levels for /ES  (thinkorswim study)
# Built Fri Dec 18, 2026, 3:24 PM PT from the GEX Desk snapshot.
# GEX source: Nasdaq delayed chains via the ES WAR ROOM GEX Desk.
# NOTE: the Dec 18 gamma refresh failed (source unreachable), so the
# gamma lines below are the Wed Dec 16, 2026 3:17 PM PT snapshot.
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
#   SPY: flip 714.15, callWall 697, putWall 695, maxPain 716
#   QQQ: flip 649.99, callWall 640, putWall 640, maxPain 650
#   (turn showPlan off for SPY/QQQ)

declare upper;

input basis = 0.0;            # /ES minus SPX, e.g. 12.5
input showGEX = yes;
input showPlan = yes;

# ---- GEX (SPX proxy, Dec 16 snapshot: SPY 696.09, net $-7.63bn/1%, short gamma)
input gammaFlip = 7141.5;
input callWall = 6970;
input putWall = 6950;
input maxPain = 7160;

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
AddLabel(showGEX, "ES WAR ROOM GEX Dec 16: SHORT GAMMA $-7.63bn/1% | flip 7142 + basis | call wall 6970 | put wall 6950 | max pain 7160", Color.MAGENTA);
AddLabel(showPlan, "Battle Plan Dec 21: bulls above 6958-60, bear case below 7135 | first support 7274-79, hold 7223 | engage 7102 flush-recover | magnets 7380 / 7435 / 7502", Color.RED);
AddLabel(yes, "Confluence: gamma flip 7142 just above the 7135 bear-case line; call wall 6970 / put wall 6950 bracket the 6958-60 critical defense (Dec 16 gamma, refresh pending)", Color.YELLOW);

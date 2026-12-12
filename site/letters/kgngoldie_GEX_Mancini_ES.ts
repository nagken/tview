# kgngoldie GEX + Mancini levels for /ES  (thinkorswim study)
# Built Fri Dec 11, 2026, 10:11 PM PT from the GEX Desk snapshot.
# GEX source: Nasdaq delayed chains via nagken.github.io/tview/letters/gex.html
# SPX levels are a SPY x10 proxy. Set "basis" = (/ES price - SPX price)
# once, and every GEX line shifts onto your futures chart correctly.
# Mancini lines are ES levels already, so basis is NOT added to them.
# Education only, not financial advice.
#
# How to install: Charts > Studies > Edit Studies > Create > paste > OK,
# name it kgngoldie_GEX_Mancini, add it to your /ES chart.
# Daily update: edit the input values below (or paste a fresh copy).
#
# Swap-in values if you put this on other charts (set basis = 0):
#   SPY: flip 723.32, callWall 720, putWall 700, maxPain 725
#   QQQ: flip 656.29, callWall 680, putWall 640, maxPain 660
#   (turn showMancini off for SPY/QQQ)

declare upper;

input basis = 0.0;            # /ES minus SPX, e.g. 12.5
input showGEX = yes;
input showMancini = yes;

# ---- GEX (SPX proxy, Dec 11 snapshot: SPY 705.37, net -$7.89bn/1%, short gamma)
input gammaFlip = 7233.2;
input callWall = 7200;
input putWall = 7000;
input maxPain = 7250;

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

# ---- Mancini Mon Dec 14 plan (ES levels, no basis)
input bearLine = 7316;        # bears in control below 7210-15, 7316 above that
input shelfTop = 7215;
input shelfBottom = 7210;
input leanRecover = 7136;     # crack 7108/7136 must recover
input actionable = 7085;      # first actionable test, recover 7096
input defend = 7015;          # bulls defend, no lower than failed breakdown 6994

plot BearLine = if showMancini then bearLine else Double.NaN;
BearLine.SetDefaultColor(Color.RED);
BearLine.SetLineWeight(2);
BearLine.SetStyle(Curve.MEDIUM_DASH);
BearLine.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot ShelfTop = if showMancini then shelfTop else Double.NaN;
ShelfTop.SetDefaultColor(Color.RED);
ShelfTop.SetLineWeight(3);
ShelfTop.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot ShelfBottom = if showMancini then shelfBottom else Double.NaN;
ShelfBottom.SetDefaultColor(Color.RED);
ShelfBottom.SetLineWeight(3);
ShelfBottom.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

AddCloud(ShelfTop, ShelfBottom, Color.DARK_RED, Color.DARK_RED);

plot LeanRecover = if showMancini then leanRecover else Double.NaN;
LeanRecover.SetDefaultColor(Color.YELLOW);
LeanRecover.SetStyle(Curve.SHORT_DASH);
LeanRecover.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot Actionable = if showMancini then actionable else Double.NaN;
Actionable.SetDefaultColor(Color.LIME);
Actionable.SetLineWeight(2);
Actionable.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

plot Defend = if showMancini then defend else Double.NaN;
Defend.SetDefaultColor(Color.LIGHT_GREEN);
Defend.SetStyle(Curve.SHORT_DASH);
Defend.SetPaintingStrategy(PaintingStrategy.HORIZONTAL);

# ---- Labels
AddLabel(showGEX, "GEX Dec 11: SHORT GAMMA -$7.89bn/1% | flip 7233 + basis | call wall 7200 | put wall 7000", Color.MAGENTA);
AddLabel(showMancini, "Mancini Dec 14: bears below 7210-15 | actionable 7085 -> recover 7096 | defend 7015 / 6994", Color.RED);
AddLabel(yes, "Confluence: call wall 7200 under the 7210-15 shelf; put wall 7000 under 7015 defend", Color.YELLOW);

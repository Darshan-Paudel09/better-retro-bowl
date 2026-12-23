  // The page behind SWITCH on a back's, tight end's or receiver's page: who starts at the five spots, and a button to put him
  // at each. The lineup itself is in src/field/45-out-of-position.js.
  const spotOpen = surface(136, 68, 'cursor:pointer;');
  const spotPage = surface(960, 540, 'cursor:pointer;');
  const SPOT_ROWS = [0, 1, 2, 3, 4].map((i) => [150, 118 + i * 62, 660, 56]), ALL_BACK = [690, 464, 250, 68];
  const takeOf = ([x, y, w]) => [x + w - 156, y + 6, 148, 44];
  let spotsUp = false;
  const spotsOf = () => (window.__brb.positions ? window.__brb.positions.profile() : null);
  function drawSpotOpen(wide = 136) {
    const g = spotOpen.getContext('2d');
    spotOpen.width = wide;                                     // also clears it
    g.imageSmoothingEnabled = false;
    button(g, [0, 0, wide, 68], RED, 'SWITCH');
  }
  drawSpotOpen();
  function drawSpots() {
    const g = spotPage.getContext('2d'), his = spotsOf();
    if (!his) { spotsUp = false; return; }
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, his.name, 480, 19, 0.5, 2);
    text(g, !his.fit ? `${his.home}. HE CAN NOT PLAY RIGHT NOW.` : `${his.home}. ${his.now ? `STARTS AT ${his.now}.` : 'ON THE BENCH.'} WHERE SHOULD HE PLAY?`, 480, 82, 0.5);
    his.spots.forEach((spot, i) => {
      const [x, y] = SPOT_ROWS[i];
      box(g, ...SPOT_ROWS[i], spot.him ? RED : NAVY);
      text(g, spot.label, x + 20, y + 21);
      text(g, spot.who ? `${spot.who}${spot.out ? `  (${spot.home})` : ''}` : 'OPEN', x + 120, y + 21, 0, 1, spot.who ? WHITE : FACT);
      if (his.fit && !spot.him) button(g, takeOf(SPOT_ROWS[i]), BLUE, !spot.who ? 'FILL' : his.now ? 'SWAP' : 'TAKE');
    });
    text(g, 'HE KEEPS HIS OWN RATINGS, SPEED AND BADGES.', 480, 438, 0.5);
    button(g, BACK, RED, '<');
    if (his.moved) button(g, ALL_BACK, RED, 'ALL BACK HOME');
  }
  spotOpen.addEventListener('click', () => { spotsUp = true; drawSpots(); update(); });
  spotPage.addEventListener('click', (e) => {
    const r = spotPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, his = spotsOf();
    if (!his || hit(BACK)) { spotsUp = false; update(); return; }
    const at = SPOT_ROWS.findIndex((row) => hit(takeOf(row)));
    if (at >= 0 && his.fit && !his.spots[at].him) window.__brb.positions.put(at);
    else if (his.moved && hit(ALL_BACK)) window.__brb.positions.reset();
    drawSpots();
  });

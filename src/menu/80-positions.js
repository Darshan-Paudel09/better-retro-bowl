  // SWITCH, on the roster: pick a back, tight end or receiver on the left, then the spot he plays on the right. One switch at
  // a time. The lineup itself is in src/field/45-out-of-position.js.
  const spotOpen = surface(120, 36, 'cursor:pointer;'), SWITCH_AT = [386, 7, 60, 18];
  const spotPage = surface(960, 540, 'cursor:pointer;');
  const SPOT_TOP = 112, manAt = (i, many) => { const step = Math.min(58, 340 / many); return [30, SPOT_TOP + i * step, 400, Math.min(52, step - 4)]; };
  const spotAt = (i) => [470, SPOT_TOP + i * 58, 460, 52], takeOf = ([x, y, w]) => [x + w - 132, y + 4, 126, 44], ALL_BACK = [690, 464, 240, 68];
  let spotsUp = false, moving = null;                                   // moving: the man picked on the left
  const spotsOf = () => (window.__brb.positions ? window.__brb.positions.now() : null);
  function drawSpotOpen() { const g = spotOpen.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 120, 36); button(g, [0, 0, 120, 36], RED, 'SWITCH'); }
  drawSpotOpen();
  function drawSpots() {
    const g = spotPage.getContext('2d'), all = spotsOf();
    if (!all) { spotsUp = false; return; }
    const man = all.men.find((one) => one.id === moving);
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, 'SWITCH POSITIONS', 480, 19, 0.5, 2);
    text(g, !man ? 'PICK A PLAYER.' : `NOW PICK WHERE ${man.name} PLAYS.`, 480, 74, 0.5);
    all.men.forEach((one, i) => {
      const spot = manAt(i, all.men.length), [x, y, w, h] = spot, line = y + h / 2 - 7;
      box(g, ...spot, one === man ? RED : NAVY);
      text(g, one.home, x + 16, line, 0, 1, one.fit ? WHITE : FACT);
      text(g, one.name, x + 70, line, 0, 1, one.fit ? WHITE : FACT);
      text(g, !one.fit ? 'OUT' : one.switched ? `AT ${one.now}` : one.now ? '' : 'BENCH', x + w - 16, line, 1, 1, one.switched ? YELLOW : FACT);
    });
    all.spots.forEach((spot, i) => {
      const at = spotAt(i), [x, y] = at, out = spot.home && spot.home !== spot.label;
      box(g, ...at, NAVY);
      text(g, spot.label, x + 16, y + 19);
      text(g, spot.who ? `${spot.who}${out ? ` (${spot.home})` : ''}` : 'OPEN', x + 70, y + 19, 0, 1, out ? YELLOW : spot.who ? WHITE : FACT);
      if (man && man.home !== spot.label && spot.id !== man.id) button(g, takeOf(at), RED, !spot.who ? 'FILL' : man.now ? 'SWAP' : 'TAKE');
    });
    text(g, 'ONE SWITCH AT A TIME.', 480, 490, 0.5);
    button(g, BACK, RED, '<');
    if (all.moved) button(g, ALL_BACK, RED, 'SWITCH BACK');
  }
  spotOpen.addEventListener('click', () => { spotsUp = true; moving = null; drawSpots(); update(); });
  spotPage.addEventListener('click', (e) => {
    const r = spotPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, all = spotsOf();
    if (!all || hit(BACK)) { spotsUp = false; update(); return; }
    const picked = all.men.find((_, i) => hit(manAt(i, all.men.length))), at = all.spots.findIndex((_, i) => hit(takeOf(spotAt(i))));
    if (picked && picked.fit) moving = picked.id;
    else if (at >= 0 && moving !== null) { if (window.__brb.positions.put(moving, at)) moving = null; }
    else if (all.moved && hit(ALL_BACK)) { window.__brb.positions.reset(); moving = null; }
    drawSpots();
  });

  // SWITCH, on the roster: the five starters as cards, the bench under them. Tap a player, then the card of the spot he should
  // play. One switch at a time. The lineup itself is in src/field/45-out-of-position.js.
  const spotOpen = surface(120, 36, 'cursor:pointer;'), SWITCH_AT = [386, 7, 60, 18];
  const spotPage = surface(960, 540, 'cursor:pointer;');
  const spotAt = (i) => [26 + i * 184, 112, 172, 170], actOf = ([x, y, w, h]) => [x + 10, y + h - 54, w - 20, 44];
  const benchAt = (i, many) => { const step = Math.min(184, 920 / many); return [26 + i * step, 330, step - 12, 74]; }, UNDO = [690, 464, 240, 68];
  let spotsUp = false, moving = null, changed = false;                                   // moving: the man who was tapped first
  const spotsOf = () => (window.__brb.positions ? window.__brb.positions.now() : null);
  function drawSpotOpen() { const g = spotOpen.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 120, 36); button(g, [0, 0, 120, 36], RED, 'SWITCH'); }
  drawSpotOpen();
  const shorten = (words, wide) => { let out = words; while (out.length > 1 && measure(out, 1) > wide) out = out.slice(0, -1); return out; };
  const starsText = (who) => `${who.stars} STAR${who.stars === 1 ? '' : 'S'}`;
  // What tapping a spot does for the man who was tapped first. Empty where he can't go.
  const actionAt = (man, spot) => (!man || man.home === spot.label ? '' : !spot.who ? 'PLAY HERE' : man.now ? 'SWAP' : 'REPLACE');
  function drawSpots() {
    const g = spotPage.getContext('2d'), all = spotsOf();
    if (!all) { spotsUp = false; return; }
    const of = (id) => all.men.find((one) => one.id === id), man = of(moving), out = of(all.moved), bench = all.men.filter((one) => !one.now);
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, 'SWITCH POSITIONS', 480, 19, 0.5, 2);
    text(g, out ? `${out.name} (${out.home}) NOW PLAYS ${out.now}.` : man ? `NOW TAP WHERE ${man.name} SHOULD PLAY.` : 'TAP THE PLAYER YOU WANT TO MOVE.', 480, 78, 0.5, 1, out || man ? YELLOW : WHITE);
    all.spots.forEach((spot, i) => {
      const at = spotAt(i), [x, y, w] = at, who = of(spot.id), action = actionAt(man, spot), middle = x + w / 2;
      box(g, ...at, who && who === man ? RED : NAVY);
      text(g, spot.label, middle, y + 14, 0.5, 2, man && who !== man && !action ? FACT : WHITE);
      text(g, who ? shorten(who.name, w - 16) : 'OPEN', middle, y + 58, 0.5, 1, who ? WHITE : FACT);
      if (who) text(g, who.switched ? `${who.home} AT ${who.now}` : starsText(who), middle, y + 84, 0.5, 1, who.switched ? YELLOW : FACT);
      if (action) button(g, actOf(at), RED, action);
    });
    text(g, 'BENCH', 26, 302, 0, 1, FACT);
    if (!bench.length) text(g, 'NOBODY', 120, 302, 0, 1, FACT);
    bench.forEach((one, i) => {
      const at = benchAt(i, bench.length), [x, y, w] = at;
      box(g, ...at, one === man ? RED : NAVY);
      text(g, shorten(one.name, w - 16), x + w / 2, y + 16, 0.5, 1, one.fit ? WHITE : FACT);
      text(g, `${one.home}  ${one.fit ? starsText(one) : 'OUT'}`, x + w / 2, y + 42, 0.5, 1, FACT);
    });
    text(g, out ? 'UNDO THIS SWITCH TO MAKE ANOTHER.' : 'ONE SWITCH AT A TIME.', 480, 430, 0.5);
    button(g, BACK, RED, '<');
    if (out) button(g, UNDO, RED, 'UNDO SWITCH');
    else if (man) button(g, UNDO, BLUE, 'CANCEL');
  }
  spotOpen.addEventListener('click', () => { spotsUp = true; moving = null; changed = false; drawSpots(); update(); });
  spotPage.addEventListener('click', (e) => {
    const r = spotPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, all = spotsOf();
    if (!all || hit(BACK)) {
      spotsUp = false;
      if (changed) window.__brb.positions.showRoster();
      update();
      return;
    }
    const bench = all.men.filter((one) => !one.now), at = all.spots.findIndex((_, i) => hit(spotAt(i))), man = all.men.find((one) => one.id === moving);
    if (all.moved !== null) { if (hit(UNDO)) { window.__brb.positions.reset(); changed = true; } }
    else if (hit(UNDO)) moving = null;
    else if (at >= 0 && actionAt(man, all.spots[at])) { changed = window.__brb.positions.put(moving, at) || changed; moving = null; }
    else {
      const tapped = at >= 0 ? all.men.find((one) => one.id === all.spots[at].id) : bench.find((_, i) => hit(benchAt(i, bench.length)));
      if (tapped && tapped.fit) moving = tapped === man ? null : tapped.id;        // a second tap lets go of him
    }
    drawSpots();
  });

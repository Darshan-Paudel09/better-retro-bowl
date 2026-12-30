  // SWITCH, on the roster: the five starters as cards, the bench under them. Drag a player to the spot he should play,
  // or tap him and then the spot. Dropped on the bench, he sits. Only one man can be out of position; he can
  // swap with a starter if that leaves one out of position. The lineup itself is in src/field/45-out-of-position.js.
  const spotOpen = surface(120, 36, 'cursor:pointer;'), SWITCH_AT = [386, 7, 60, 18];
  const spotPage = surface(960, 540, 'cursor:pointer;');
  const spotAt = (i) => [26 + i * 184, 112, 172, 170], actOf = ([x, y, w, h]) => [x + 10, y + h - 54, w - 20, 44];
  const benchAt = (i, many) => { const step = Math.min(184, 920 / many); return [26 + i * step, 322, step - 12, 98]; }, UNDO = [690, 464, 240, 68];
  let spotsUp = false, moving = null, changed = false, note = '';                        // moving: the man who was tapped first. note: why a move didn't work
  let press = null, dropped = false;                                                    // press: the man under the finger, and where it is
  const BENCH_AREA = [0, 290, 960, 140];
  const spotsOf = () => (window.__brb.positions ? window.__brb.positions.now() : null);
  function drawSpotOpen() { const g = spotOpen.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 120, 36); button(g, [0, 0, 120, 36], RED, 'SWITCH'); }
  drawSpotOpen();
  const shorten = (words, wide) => { let out = words; while (out.length > 1 && measure(out, 1) > wide) out = out.slice(0, -1); return out; };
  const starsText = (who) => `${who.stars} STAR${who.stars === 1 ? '' : 'S'}`;
  // What a spot does for a man: the word on its button, or why he can't have it.
  function moveTo(man, i, all) {
    const spot = all.spots[i], out = all.men.find((one) => one.id === all.moved);
    if (!man || spot.id === man.id) return {};
    if (man.out && man.out !== 'BENCHED') return { no: `${man.name} IS ${man.out}.` };
    const who = all.men.find((one) => one.id === spot.id);
    if (out && who && man.now && (man === out || who === out) && (man.home === who.home || man.now === spot.label)) return { act: 'SWAP' };
    const act = spot.who ? 'REPLACE' : 'PLAY HERE';
    if (man.home === spot.label) return man.now === man.home ? { no: `${man.name} ALREADY STARTS AT ${man.home}.` } : { act };
    if (out && out !== man && out !== who) return { no: `ONLY ONE PLAYER CAN BE OUT OF POSITION, AND ${out.name} ALREADY IS.` };
    if (spot.who && !man.spare) return { no: `NO OTHER ${man.home} CAN START FOR ${man.name}, SO HE CAN ONLY FILL AN OPEN SPOT.` };
    return { act };
  }
  function move(man, i, all) {
    const { act, no } = moveTo(man, i, all), P = window.__brb.positions;
    if (act && (act === 'SWAP' ? P.trade(man.id, i) : man.home === all.spots[i].label ? P.start(man.id, i) : P.put(man.id, i))) changed = true;
    else if (act) note = 'THAT MOVE DID NOT WORK.';
    if (no) note = no;
  }
  const canSit = (who, man) => !!who && (!man || who === man);        // BENCH shows until he is about to go somewhere
  function drawSpots() {
    const g = spotPage.getContext('2d'), all = spotsOf();
    if (!all) { spotsUp = false; return; }
    const of = (id) => all.men.find((one) => one.id === id), man = of(moving), out = of(all.moved), bench = all.men.filter((one) => !one.now);
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, 'SWITCH POSITIONS', 480, 19, 0.5, 2);
    const held = press && press.on ? of(press.id) : null, chosen = held || man;
    text(g, note || (chosen ? `${held ? 'DROP' : 'TAP WHERE'} ${chosen.name} ${held ? 'WHERE HE SHOULD PLAY.' : 'SHOULD PLAY.'}` : out ? `${out.name} (${out.home}) NOW PLAYS ${out.now}.` : 'DRAG A PLAYER TO WHERE HE SHOULD PLAY.'), 480, 78, 0.5, 1, note || chosen || out ? YELLOW : WHITE);
    all.spots.forEach((spot, i) => {
      const at = spotAt(i), [x, y, w] = at, who = of(spot.id), action = moveTo(chosen, i, all).act, over = held && within(press, at), middle = x + w / 2;
      box(g, ...at, (who && who === chosen) || (over && action) ? RED : NAVY);
      const own = who && who.switched ? `(${who.home})` : '';
      const side = own ? measure(own, 1) / 2 + 2 : 0;                // both together in the middle
      if (own) text(g, own, middle + measure(spot.label, 2) / 2 - side + 4, y + 22, 0, 1, YELLOW);
      text(g, spot.label, middle - side, y + 14, 0.5, 2, own ? YELLOW : chosen && who !== chosen && !action ? FACT : WHITE);
      text(g, who ? shorten(who.name, w - 16) : 'OPEN', middle, y + 58, 0.5, 1, who ? WHITE : FACT);
      if (who) text(g, starsText(who), middle, y + 84, 0.5, 1, FACT);
      if (action) button(g, actOf(at), RED, action);
      else if (!held && canSit(who, man)) button(g, actOf(at), BLUE, 'BENCH');
    });
    text(g, 'BENCH', 26, 297, 0, 1, FACT);
    if (!bench.length) text(g, 'NOBODY', 120, 297, 0, 1, FACT);
    bench.forEach((one, i) => {
      const at = benchAt(i, bench.length), [x, y, w] = at;
      box(g, ...at, one === chosen ? RED : NAVY);
      text(g, shorten(one.name, w - 16), x + w / 2, y + 10, 0.5, 1, one.fit ? WHITE : FACT);
      text(g, shorten(`${one.home}  ${one.out || starsText(one)}`, w - 8), x + w / 2, y + 32, 0.5, 1, FACT);
      if (one.out === 'BENCHED') button(g, [x + 8, y + 52, w - 16, 38], RED, w > 130 ? 'UNBENCH' : 'PLAY');
    });
    text(g, 'ONLY ONE PLAYER CAN BE OUT OF POSITION.', 480, 436, 0.5);
    button(g, BACK, RED, '<');
    if (out) button(g, UNDO, RED, 'UNDO SWITCH');
    else if (man) button(g, UNDO, BLUE, 'CANCEL');
    if (held) {                                                  // the man in your hand
      const [x, y, w, h] = [press.x - 80, press.y - 35, 160, 70];
      box(g, x, y, w, h, RED);
      text(g, shorten(held.name, w - 16), press.x, y + 12, 0.5, 1, WHITE);
      text(g, `${held.home}  ${starsText(held)}`, press.x, y + 40, 0.5, 1, WHITE);
    }
  }
  const within = (p, [x, y, w, h]) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
  const pointAt = (e) => { const r = spotPage.getBoundingClientRect(); return { x: Math.round((e.clientX - r.left) * 960 / r.width), y: Math.round((e.clientY - r.top) * 540 / r.height) }; };
  spotPage.addEventListener('pointerdown', (e) => {
    const p = pointAt(e), all = spotsOf();
    dropped = false;
    press = null;
    if (!all || !e.isPrimary) return;
    const bench = all.men.filter((one) => !one.now), at = all.spots.findIndex((_, i) => within(p, spotAt(i)));
    const id = at >= 0 ? all.spots[at].id : (bench.find((_, i) => within(p, benchAt(i, bench.length))) || {}).id;
    if (all.men.some((one) => one.id === id)) press = { ...p, id, from: p, on: false };
    try { spotPage.setPointerCapture(e.pointerId); } catch (err) { /* a drag past the edge is lost, that's all */ }
  });
  spotPage.addEventListener('pointermove', (e) => {
    if (!press || !e.isPrimary) return;
    Object.assign(press, pointAt(e));
    if (!press.on && Math.hypot(press.x - press.from.x, press.y - press.from.y) < 14) return;
    if (!press.on) { moving = null; note = ''; }
    press.on = true;
    drawSpots();
  });
  spotPage.addEventListener('pointerup', (e) => {
    if (!press || !e.isPrimary) return;
    const p = press, all = spotsOf(), man = all && all.men.find((one) => one.id === p.id);
    press = null;
    if (!p.on) return;                                           // a tap: the click does it
    dropped = true;
    const at = man ? all.spots.findIndex((_, i) => within(p, spotAt(i))) : -1;
    if (at >= 0) move(man, at, all);
    else if (man && man.now && within(p, BENCH_AREA)) changed = window.__brb.positions.bench(man.id, true) || changed;
    drawSpots();
  });
  spotPage.addEventListener('pointercancel', () => { press = null; drawSpots(); });
  spotOpen.addEventListener('click', () => { spotsUp = true; moving = press = null; note = ''; changed = dropped = false; drawSpots(); update(); });
  spotPage.addEventListener('click', (e) => {
    if (dropped) { dropped = false; return; }
    note = '';
    const r = spotPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, all = spotsOf();
    if (!all || hit(BACK)) {
      spotsUp = false;
      if (changed) window.__brb.positions.showRoster();
      update();
      return;
    }
    const bench = all.men.filter((one) => !one.now), at = all.spots.findIndex((_, i) => hit(spotAt(i))), man = all.men.find((one) => one.id === moving);
    const starter = at >= 0 ? all.men.find((one) => one.id === all.spots[at].id) : null;
    const card = bench.findIndex((_, i) => hit(benchAt(i, bench.length))), sub = bench[card];
    if (sub && sub.out === 'BENCHED' && py >= benchAt(card, bench.length)[1] + 50) { changed = window.__brb.positions.bench(sub.id, false) || changed; moving = null; }
    else if (at >= 0 && canSit(starter, man) && hit(actOf(spotAt(at)))) { changed = window.__brb.positions.bench(starter.id, true) || changed; moving = null; }
    else if (hit(UNDO)) { if (all.moved !== null) { window.__brb.positions.reset(); changed = true; } moving = null; }
    else if (at >= 0 && man && starter !== man) { move(man, at, all); moving = null; }
    else {
      const tapped = at >= 0 ? starter : sub;
      if (tapped && (tapped.fit || tapped.out === 'BENCHED')) moving = tapped === man ? null : tapped.id;        // a second tap lets go of him
      else if (tapped) note = `${tapped.name} IS ${tapped.out}.`;
    }
    drawSpots();
  });

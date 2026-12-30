  // The BADGES screen, opened from a player's profile, and the weather sign before the snap.
  // What each badge does is in src/field/32-badges.js.
  const badgeOpen = surface(148, 68, 'cursor:pointer;');
  const badgePage = surface(960, 540, 'cursor:pointer;');
  const PAY_COLOR = '#1f8f3a';
  const PICKS = [0, 1, 2].map((i) => [40 + i * 300, 112, 280, 330]);
  const pickOf = ([x, y, w]) => [x + (w - 180) / 2, y + 264, 180, 54];
  let badgesOpen = false, sureOf = null;           // sureOf: the badge that costs credits if it is pressed once more
  const costOf = (p, id) => (p.picked.includes(id) ? p.cost : 0);           // only taking one off costs
  const isFull = (p, id) => p.picked.length >= p.slots && !p.picked.includes(id);
  const profileOf = () => (window.__brb.badges ? window.__brb.badges.profile() : null);
  // The button in the row under a player's page.
  function drawBadgeOpen() { const g = badgeOpen.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 148, 68); button(g, [0, 0, 148, 68], RED, 'BADGES'); }
  drawBadgeOpen();
  // The badges he is wearing, in the gap under VALUE. Two long names don't fit, then it is only the pictures.
  const badgeWorn = surface(380, 38, 'pointer-events:none;'), WORN_SPOT = [39, 128, 190, 19];
  let wornShown = '';
  function drawWorn(his) {
    if (wornShown === his.picked.join()) return;
    wornShown = his.picked.join();
    const g = badgeWorn.getContext('2d'), named = his.picked.map((id) => [id, (his.list.find(([one]) => one === id) || [])[1] || '']);
    const wide = ([, name]) => 42 + measure(name, 1) + 16, names = named.reduce((sum, one) => sum + wide(one), 0) <= 396;
    g.clearRect(0, 0, 380, 38);
    let x = 0;
    for (const one of named) {
      if (BADGE_ART[one[0]]) drawIcon(g, BADGE_ART[one[0]], x, 2, 2);
      if (names) text(g, one[1], x + 42, 12);
      x += names ? wide(one) : 44;
    }
  }
  function wrap(line, width) {
    const out = [''];
    for (const word of line.split(' ')) {
      if (measure(`${out[out.length - 1]} ${word}`, 1) > width) out.push(word); else out[out.length - 1] = `${out[out.length - 1]} ${word}`.trim();
    }
    return out;
  }
  function drawBadges() {
    const g = badgePage.getContext('2d'), p = profileOf();
    if (!p) { badgesOpen = false; return; }
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, p.name, 480, 19, 0.5, 2);
    text(g, !p.slots ? 'BADGES OPEN AT 5 STARS.' : `PICK ${p.slots}.`, 480, 88, 0.5);
    if (p.slots && p.cost) creditText(g, `${p.credits}$`, 40, 28);
    p.list.forEach(([id, name, about], i) => {
      const [x, y, w, h] = PICKS[i], has = p.picked.includes(id);
      box(g, x, y, w, h, has ? RED : NAVY);
      if (BADGE_ART[id]) drawIcon(g, BADGE_ART[id], x + w / 2 - 32, y + 12, 4);
      text(g, name, x + w / 2, y + 84, 0.5);
      const lines = wrap(about, w - 30), step = Math.min(24, 148 / lines.length);          // all of it above the button
      lines.forEach((line, n) => text(g, line, x + w / 2, Math.round(y + 112 + n * step), 0.5));
      if (!p.slots) return;
      const spot = pickOf(PICKS[i]), price = p.cost ? ` ${p.cost}$` : '', poor = p.credits < p.cost;
      button(g, spot, sureOf === id ? (poor ? '#5b6480' : PAY_COLOR) : has ? NAVY : isFull(p, id) ? '#5b6480' : BLUE);
      creditText(g, sureOf === id ? (poor ? price.trim() : `PAY${price}`) : has ? `REMOVE${price}` : isFull(p, id) ? 'FULL' : 'PICK', spot[0] + 92, spot[1] + 18, 0.5);
    });
    const nameOf = (id) => p.list.find(([one]) => one === id)[1];
    if (sureOf) text(g, p.credits >= p.cost ? `${nameOf(sureOf)} COMES OFF. PRESS AGAIN TO PAY.` : 'NOT ENOUGH CREDITS.', 480, 454, 0.5, 1, '#ffe14d');
    else if (p.slots && p.picked.length >= p.slots) text(g, 'REMOVE A BADGE TO PICK ANOTHER.', 480, 454, 0.5);
    else if (p.slots === 1) text(g, 'A SECOND BADGE OPENS AT 6 STARS.', 480, 454, 0.5);
    button(g, BACK, RED, '<');
  }
  badgeOpen.addEventListener('click', () => { badgesOpen = true; sureOf = null; drawBadges(); });
  badgePage.addEventListener('click', (e) => {
    const r = badgePage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, p = profileOf();
    if (!p || hit(BACK)) { badgesOpen = false; return; }
    const at = PICKS.findIndex((card) => hit(pickOf(card)));
    const id = at >= 0 && p.slots ? p.list[at][0] : null, again = id !== null && sureOf === id;
    if (id && isFull(p, id)) return;
    if (again && p.credits < p.cost) return;
    sureOf = id && !again && costOf(p, id) ? id : null;
    if (id && !sureOf) window.__brb.badges.pick(id);
    drawBadges();
  });

  // RAIN or SNOW, and how strong the wind is with an arrow the way it blows, longer and coloured by how strong it is, and
  // how many yards it moves a 40 yard pass. The same number, 0 to 9, the game shows on kicks.
  const WIND_COLORS = [WHITE, '#4be36a', '#ffe14d', '#ff3b30', '#8a0000'];
  const windColor = (n) => WIND_COLORS[n <= 2 ? 0 : n <= 4 ? 1 : n <= 6 ? 2 : n <= 8 ? 3 : 4];
  const skySign = surface(300, 30, 'pointer-events:none;');
  let skyShown = '';
  function drawSky(canvas, inMatch) {
    const sky = inMatch && window.__brb.sky ? window.__brb.sky() : null;
    if (sky) {
      const label = [['', 'RAIN', 'SNOW'][sky.type], sky.wind > 0 ? String(sky.wind) : ''].filter(Boolean).join('  ');
      const yards = sky.yards > 0 ? `${sky.yards} YD` : '', now = `${label}|${sky.dir}|${yards}`;
      if (skyShown !== now) {
        skyShown = now;
        const g = skySign.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.clearRect(0, 0, 300, 30);
        g.fillStyle = 'rgba(0,0,0,.75)';                // it sits on the crowd
        g.fillRect(0, 0, 14 + measure(label, 1) + (sky.wind > 0 ? 38 : 0) + (yards ? measure(yards, 1) + 8 : 0), 30);
        text(g, label, 7, 6);
        if (sky.wind > 0) {
          const a = sky.dir * Math.PI / 4, dx = Math.cos(a), dy = -Math.sin(a), x = measure(label, 1) + 31, y = 15;
          const n = sky.wind, long = 10 * sky.share, head = 4 + 4 * sky.share, arrow = (width, color) => {
            pixelLine(g, x - dx * long, y - dy * long, x + dx * long, y + dy * long, width, color);
            for (const turn of [2.5, -2.5]) pixelLine(g, x + dx * long, y + dy * long, x + dx * long + Math.cos(-a + turn) * head, y + dy * long + Math.sin(-a + turn) * head, width, color);
          };
          if (n > 8) arrow(8, WHITE);                      // the dark reds need an outline to show up
          arrow(4, windColor(n));
          text(g, yards, x + 22, 6);
        }
      }
    }
    place(skySign, canvas, window.__brb.replaying && window.__brb.replaying() ? 52 : 8, 22, 150, 15, !!sky);      // the game's replay mark is in the corner
  }

  // The red circle of the DIME badge, on the grass where the pass will come down.
  const ring = surface(48, 28, 'pointer-events:none;');
  // Zoomed out that far there is nothing above the crowd, so the mod draws more stands (src/field/51-stands.js). If it can't, the scoreboard reaches down to the crowd.
  const HUD = 16.8, band = surface(4, 4, 'pointer-events:none;background:#000;');
  (() => {
    const g = ring.getContext('2d');
    for (let y = 0; y < 14; y++) for (let x = 0; x < 24; x++) {
      const far = Math.hypot((x - 11.5) / 11.5, (y - 6.5) / 6.5), dot = Math.hypot((x - 11.5) / 2.2, (y - 6.5) / 1.4) < 1;
      if (dot || (far <= 1.02 && far > 0.78)) { g.fillStyle = RED; g.fillRect(x * 2, y * 2, 2, 2); }
    }
  })();
  // While the camera is still on its way there: an arrow at the edge, so the circle is only ever shown where the ball lands.
  const further = [1, -1].map((way) => {
    const c = surface(20, 28, 'pointer-events:none;'), g = c.getContext('2d');
    for (let y = 0; y < 14; y++) {
      const n = Math.min(y, 13 - y) + 2;
      g.fillStyle = RED;
      g.fillRect(way > 0 ? 0 : 20 - n * 2, y * 2, n * 2, 2);
    }
    return c;
  });
  let aiming = false;                              // only a match has a ball to look at
  function moveRing() {
    const canvas = document.querySelector('canvas'), view = window.__brb.view, spot = aiming && !paused && view && window.__brb.dime ? window.__brb.dime() : null;
    const k = view ? 480 / view.w : 1, w = 24 * k, h = 14 * k;
    const x = spot ? (spot.x - view.x) * k : 0, y = spot ? (spot.y - view.y) * 270 / view.h : 0;
    const seen = spot && x > w / 2 && x < 480 - w / 2;
    if (canvas && seen) place(ring, canvas, x - w / 2, y - h / 2, w, h, true);
    else if (ring.style.display !== 'none') ring.style.display = 'none';
    further.forEach((arrow, left) => {
      if (canvas && spot && !seen && (x < 240) === (left === 1)) place(arrow, canvas, left ? 4 : 466, y - 7, 10, 14, true);
      else if (arrow.style.display !== 'none') arrow.style.display = 'none';
    });
    const gap = canvas && view && aiming && !paused ? -view.y * 270 / view.h : 0;
    place(band, canvas, 0, HUD, 480, gap - HUD + 0.5, gap > HUD && !window.__brb.stands);
    nextFrame(moveRing);
  }

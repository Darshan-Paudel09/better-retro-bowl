  // The MY PLAYS screens: your three plays, then pick a formation, then a route for each player.
  // The formations and routes come from src/field/25-playbook.js, the unlock rules from 26-my-plays.js.
  let onPlays = null;                    // null, 'plays', 'formation' or 'routes'
  let draft = null;                      // the play being drawn: { slot, formation, routes, flip, pick, look }
  const GRASS = '#4f9427', GRASS_DARK = '#478a22', GREEN = '#4be36a', SKY = '#7fb2ff', GRAY = '#5b6480';
  const LABELS = { quickout: 'QUICK OUT', offtackle: 'OFF TACKLE', leadout: 'LEAD OUT', bubble: 'SCREEN', 'empty wide back': 'EMPTY WIDE', 'receiver back': 'WR BACK' };
  const labelOf = (name) => LABELS[name] || name.toUpperCase();
  const starsOf = (half) => (half === null ? 'NONE' : `${half / 2} STARS`);
  const bookOf = () => { const b = window.__brb.playbook; return b && b.ratings ? b : null; };
  window.__brb.myPlays = () => (Array.isArray(settings.custom) ? settings.custom : []);

  function pixelLine(g, x0, y0, x1, y1, size, color) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / (size / 2)));
    g.fillStyle = color;
    for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n - size / 2), Math.round(y0 + (y1 - y0) * i / n - size / 2), size, size);
  }
  function man(g, x, y, size, color) {
    g.fillStyle = '#111';
    g.fillRect(x - 2 * size, y - size, 4 * size, 5 * size);
    g.fillStyle = color;
    g.fillRect(x - 2 * size, y - 4 * size, 4 * size, 3 * size);
    g.fillRect(x - 3 * size, y - size, 6 * size, 2.5 * size);
  }
  // Draws a formation and its routes. Upfield is right. The view is 500 by 336 game pixels, the ball `ball` from the left.
  function drawField(g, [x, y, w, h], formation, routes = [], flip = false, picked = -1, ball = 160, big = 3) {
    const book = bookOf(), f = book.formations[formation], k = w / 500, side = flip ? -1 : 1;
    const at = (depth, fieldY) => [x + (ball - depth) * k, y + (fieldY - 132) * k];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = GRASS;
    g.fillRect(x, y, w, h);
    for (let i = -4; i < 5; i++) {
      const at5 = x + (ball + i * 100) * k;                        // a line every 5 yards, blue where the ball is
      if (i % 2) { g.fillStyle = GRASS_DARK; g.fillRect(at5, y, 100 * k, h); }
      pixelLine(g, at5, y, at5, y + h, Math.max(1, 2 * k), i ? 'rgba(255,255,255,.55)' : '#5a7dff');
    }
    const thin = w < 300, size = thin ? 1 : big, line = thin ? 2 : 5;
    book.jobs.forEach((job, i) => {
      if (!routes[i]) return;
      const [depth, width] = f[job], y0 = 300 + book.spread(f, width, side, 300), block = book.blocks.includes(routes[i]);
      const back = (job === 'RB' && !f.out) || f.ball === job;
      const color = i === picked ? '#ffe14d' : block ? WHITE : back ? SKY : GREEN;
      let [px, py] = at(depth, y0);
      for (const [up, to] of book.bend(y0, book.routes[routes[i]], -(Math.sign(width) || 1) * side)) {
        const [nx, ny] = at(depth - up * 20, to);
        pixelLine(g, px, py, nx, ny, line, color);
        [px, py] = [nx, ny];
      }
      g.fillStyle = color;
      if (block) g.fillRect(px - line / 2, py - line * 1.5, line, line * 3); else g.fillRect(px - line, py - line, line * 2, line * 2);
    });
    for (const [depth, width] of [[10, 0], [15, -15], [15, 15], [20, -30], [20, 30]]) man(g, ...at(depth, 300 + width), size, '#c9ccd6');
    const [qx, qy] = at(f.under ? 40 : 100, 300);
    man(g, qx, qy, size, '#ff9d2e');
    if (!thin) write(g, 'QB', Math.round(f.under ? qx - 12 : qx - 48), Math.round(f.under ? qy - 4 * size - 17 : qy - 7), 2, '#ff9d2e');   // under center there is only room above him
    book.jobs.forEach((job, i) => {
      const [px, py] = at(f[job][0], 300 + book.spread(f, f[job][1], side, 300));
      man(g, px, py, size, i === picked ? '#ffe14d' : RED);
      const crowded = book.jobs.some((o) => o !== job && f[o][0] > f[job][0] && f[o][0] - f[job][0] < 50 && Math.abs(f[o][1] - f[job][1]) < 30);
      const below = f.under && job !== 'RB' && f[job][0] >= 60;      // between the QB and the back
      if (!thin) write(g, job, Math.round(below ? px - job.length * 6 : crowded ? px + 20 : px - 24 - job.length * 12), Math.round(below ? py + 4 * size + 3 : py - 7), 2, i === picked ? '#ffe14d' : WHITE);
    });
    g.restore();
  }
  // A small picture of one route, facing the same way as the field. down: 1 if the middle of the field is below him.
  function drawRoute(g, [x, y, w, h], route, down) {
    const steps = [[0, 0], ...bookOf().routes[route]].map(([up, a]) => [up * 20, a * down]);
    const range = (n) => { const all = steps.map((s) => s[n]); return [Math.min(...all), Math.max(...all)]; };
    const [back, far] = range(0), [top, bottom] = range(1);
    const k = Math.min(w / Math.max(far - back, 160), h / Math.max(bottom - top, 60));
    const at = ([up, a]) => [x + (w - (far - back) * k) / 2 + (up - back) * k, y + h / 2 + (a - (top + bottom) / 2) * k];
    const color = bookOf().blocks.includes(route) ? WHITE : GREEN;
    for (let i = 1; i < steps.length; i++) pixelLine(g, ...at(steps[i - 1]), ...at(steps[i]), 4, color);
    const end = at(steps[steps.length - 1]), start = at(steps[0]);
    g.fillStyle = color;
    g.fillRect(Math.round(end[0]) - 4, Math.round(end[1]) - 4, 8, 8);
    man(g, Math.round(start[0]), Math.round(start[1]), 1.5, RED);
  }

  const cardAt = (i) => [36 + i * 302, 104, 284, 336], cardButton = (i) => [36 + i * 302 + 52, 372, 180, 58];
  const LOOK = [184, 62, 592, 398], EARLIER = [76, 230, 72, 62], LATER = [812, 230, 72, 62], PICK = [390, 472, 180, 58];
  const ROUTES_BALL = 200, FIELD = [24, 58, 500, 336], SAVE = [762, 466, 180, 62], FLIP = [612, 466, 140, 62], CHANGE = [418, 466, 184, 62];
  const jobAt = (i) => [22 + i * 101, 402, 98, 54];
  const routeAt = (i) => [542 + (i % 3) * 134, 82 + Math.floor(i / 3) * 75, 128, 70];

  function drawPlays(g) {
    const book = bookOf();
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    button(g, BACK, RED, '<');
    if (!book) { text(g, 'MY PLAYS', 480, 19, 0.5, 2); text(g, 'NOT AVAILABLE HERE.', 480, 250, 0.5); return; }
    if (onPlays === 'formation') {
      const names = Object.keys(book.formations);
      text(g, labelOf(names[draft.look]), 480, 14, 0.5, 2);
      drawField(g, LOOK, names[draft.look], [], false, -1, 270, 4);
      button(g, EARLIER, RED, '<');
      button(g, LATER, RED, '>');
      button(g, PICK, RED, 'PICK');
      text(g, `${draft.look + 1} OF ${names.length}`, 680, 490, 0.5);
      return;
    }
    if (onPlays === 'routes') {
      const job = book.jobs[draft.pick];
      text(g, `PLAY ${draft.slot + 1}: ${labelOf(draft.formation)}`, 480, 14, 0.5, 2);
      drawField(g, FIELD, draft.formation, draft.routes, draft.flip, draft.pick, ROUTES_BALL);
      book.jobs.forEach((name, i) => button(g, jobAt(i), i === draft.pick ? RED : draft.routes[i] ? PANEL : GRAY, name));
      text(g, `${job} ROUTE`, 741, 58, 0.5);
      book.choices(draft.formation, job).forEach((route, i) => {
        const [x, y, w] = routeAt(i), chosen = draft.routes[draft.pick] === route, label = labelOf(route);
        g.fillStyle = chosen ? '#ffe14d' : PANEL;
        g.fillRect(x, y, w, 70);
        g.fillStyle = GRASS;
        g.fillRect(x + 3, y + 3, w - 6, 47);
        drawRoute(g, [x + 14, y + 11, w - 28, 30], route, book.formations[draft.formation][job][1] * (draft.flip ? -1 : 1) >= 0 ? -1 : 1);
        write(g, label, Math.round(x + (w - textWidth(label, 2)) / 2), y + 53, 2, chosen ? '#111' : WHITE);
      });
      const left = draft.routes.filter((r) => !r).length;
      text(g, left ? `${left} LEFT TO PICK` : 'READY TO SAVE', 250, 486, 0.5);
      button(g, CHANGE, RED, 'FORMATION');
      button(g, FLIP, RED, 'FLIP');
      button(g, SAVE, left ? GRAY : RED, 'SAVE');
      return;
    }
    const ratings = book.ratings();
    text(g, 'MY PLAYS', 480, 19, 0.5, 2);
    text(g, ratings.oc === null && ratings.qb === null ? 'LOAD YOUR CAREER TO SEE WHAT IS UNLOCKED.' : `OFF. COORDINATOR: ${starsOf(ratings.oc)}   QB: ${starsOf(ratings.qb)}`, 480, 70, 0.5);
    book.unlocks.forEach((need, i) => {
      const [x, y, w] = cardAt(i), mid = x + w / 2, play = window.__brb.myPlays()[i], ok = book.valid(play), open = book.unlocked(i, ratings);
      panel(g, cardAt(i));
      text(g, `PLAY ${i + 1}`, mid, y + 12, 0.5);
      if (ok) {
        drawField(g, [x + 14, y + 42, 256, 172], play.formation, play.routes, play.flip);
        if (!open) {
          g.fillStyle = 'rgba(60,64,78,.72)';
          g.fillRect(x + 14, y + 42, 256, 172);
          padlock(g, mid, y + 128, 6);
        }
      }
      else { g.fillStyle = '#1a3f9f'; g.fillRect(x + 14, y + 42, 256, 172); text(g, open ? 'EMPTY' : 'LOCKED', mid, y + 118, 0.5); }
      if (open) {
        if (ok) text(g, labelOf(play.formation), mid, y + 230, 0.5);
        button(g, cardButton(i), RED, ok ? 'EDIT' : 'CREATE');
      } else {
        text(g, ok ? 'LOCKED. NEEDS A' : 'NEEDS A', mid, y + 230, 0.5);
        const needs = [need.oc && `${need.oc / 2} STAR OC`, need.qb && `${need.qb / 2} STAR QB`].filter(Boolean);
        needs.forEach((line, n) => text(g, n ? `AND ${line}` : line, mid, y + 262 + n * 30, 0.5));
      }
    });
    text(g, 'CALL EACH PLAY ONCE PER GAME.', 500, 466, 0.5);
    text(g, 'NO LIMIT IN PRACTICE.', 500, 496, 0.5);
  }

  function clickPlays(hit) {
    const book = bookOf();
    if (hit(BACK) || !book) {
      onPlays = onPlays === 'plays' || !book ? null : onPlays === 'formation' && draft.formation ? 'routes' : 'plays';
      return;
    }
    if (onPlays === 'plays') {
      const i = book.unlocks.findIndex((_, n) => hit(cardButton(n)));
      if (i < 0 || !book.unlocked(i)) return;
      const play = window.__brb.myPlays()[i];
      draft = book.valid(play) ? { slot: i, formation: play.formation, routes: [...play.routes], flip: !!play.flip, pick: 0 } : { slot: i, formation: null, routes: [], flip: false, pick: 0, look: 0 };
      onPlays = draft.formation ? 'routes' : 'formation';
    } else if (onPlays === 'formation') {
      const names = Object.keys(book.formations), step = hit(LATER) ? 1 : hit(EARLIER) ? -1 : 0;
      draft.look = (draft.look + step + names.length) % names.length;      // goes round
      if (!hit(PICK)) return;
      const name = names[draft.look];
      if (name !== draft.formation) Object.assign(draft, { formation: name, routes: book.jobs.map(() => null), pick: 0 });
      onPlays = 'routes';
    } else {
      const f = book.formations[draft.formation], k = FIELD[2] / 500;
      const near = book.jobs.findIndex((job, i) => hit(jobAt(i)) || hit([FIELD[0] + (ROUTES_BALL - f[job][0]) * k - 14, FIELD[1] + (168 + book.spread(f, f[job][1], draft.flip ? -1 : 1, 300)) * k - 14, 28, 28]));
      if (near >= 0) { draft.pick = near; return; }
      const route = book.choices(draft.formation, book.jobs[draft.pick]).find((_, i) => hit(routeAt(i)));
      if (route) {
        draft.routes[draft.pick] = route;
        const next = draft.routes.findIndex((r) => !r);              // on to the next player without one
        if (next >= 0) draft.pick = next;
      } else if (hit(CHANGE)) {
        draft.look = Object.keys(book.formations).indexOf(draft.formation);
        onPlays = 'formation';
      } else if (hit(FLIP)) draft.flip = !draft.flip;
      else if (hit(SAVE) && draft.routes.every(Boolean)) {
        const mine = [0, 1, 2].map((n) => window.__brb.myPlays()[n] || null);
        mine[draft.slot] = { formation: draft.formation, routes: draft.routes, flip: draft.flip };
        settings.custom = mine;
        settings.myPlays = true;                                     // you just made one, so switch it on
        save();
        onPlays = 'plays';
      }
    }
  }

  // A yellow padlock around a middle point, on squares of the given size.
  function padlock(g, x, y, size) {
    const art = (color, l, t, w, h) => { g.fillStyle = color; g.fillRect(Math.round(x + l * size), Math.round(y + t * size), w * size, h * size); };
    art('#111', -6, -1, 12, 9);
    art('#111', -5, -8, 10, 8);
    art('#e8e8e8', -4, -7, 8, 2);
    art('#e8e8e8', -4, -7, 2, 7);
    art('#e8e8e8', 2, -7, 2, 7);
    art('#111', -2, -5, 4, 5);
    art('#ffd23d', -5, 0, 10, 7);
    art('#111', -1, 2, 2, 3);
  }

  // Before the snap: a button for each of your plays, with a lock on any your team can't run any more. Keys 1, 2 and 3 do the same.
  const calls = surface(330, 44, 'cursor:pointer;');
  const cg = calls.getContext('2d');
  let ready = [], callsDrawn = '';
  const callAt = (i) => [330 - (ready.length - i) * 110, 0, 108, 44];
  function drawCalls(canvas, inMatch) {
    const book = bookOf();
    ready = inMatch && book && !paused ? book.calls() : [];
    const now = JSON.stringify(ready);
    if (now !== callsDrawn) {
      callsDrawn = now;
      cg.imageSmoothingEnabled = false;
      cg.clearRect(0, 0, 330, 44);
      ready.forEach((c, i) => {
        const [x, y, w, h] = callAt(i), locked = c.locked && !c.on;
        button(cg, callAt(i), c.on ? BLUE : c.used || locked ? GRAY : RED, c.used && !c.on ? 'USED' : `PLAY ${c.n + 1}`);
        if (!locked) return;
        cg.fillStyle = 'rgba(40,44,58,.65)';
        cg.fillRect(x + 6, y + 3, w - 9, h - 10);
        padlock(cg, x + (w + 3) / 2, y + 19, 2);
      });
    }
    place(calls, canvas, 312, 246, 165, 22, ready.length > 0);
  }
  calls.addEventListener('click', (e) => {
    const r = calls.getBoundingClientRect(), px = (e.clientX - r.left) * 330 / r.width;
    const c = ready.find((_, i) => { const [x, , w] = callAt(i); return px >= x && px <= x + w; });
    if (c) bookOf().call(c.n);
  });
  window.addEventListener('keydown', (e) => {
    const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (n >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && ready.some((c) => c.n === n)) bookOf().call(n);
  });


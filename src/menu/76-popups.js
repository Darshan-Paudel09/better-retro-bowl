  // The little signs over a player: red with its picture when his badge just helped, black for a broken up pass or a wet ball.
  // The field code calls __brb.pop(words, side, where), and where() is his spot on the field.
  const POP_TIME = 1900, POP_LIMIT = 4;
  let pops = [];
  const freePops = [];
  const clearPops = () => { for (const p of pops) { p.node.style.display = 'none'; freePops.push(p.node); } pops = []; };
  window.__brb.clearSigns = clearPops;
  window.__brb.pop = (words, side, where, badge) => {
    if (pops.length >= POP_LIMIT) { const old = pops.shift(); old.node.style.display = 'none'; freePops.push(old.node); }
    const node = freePops.pop() || surface(10, 38, 'pointer-events:none;'), ours = side === 'ours';
    const wide = Math.ceil(measure(words, 1)) + (ours ? 60 : 22);
    node.width = wide;                                  // this also clears it
    const g = node.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = ours ? WHITE : '#000';
    g.fillRect(3, 0, wide - 6, 38);
    g.fillRect(0, 3, wide, 32);
    if (ours) {
      g.fillStyle = RED;
      g.fillRect(6, 3, wide - 12, 32);
      g.fillRect(3, 6, wide - 6, 26);
      g.fillStyle = NAVY;
      g.fillRect(4, 3, 34, 32);
      if (BADGE_ART[badge]) drawIcon(g, BADGE_ART[badge], 5, 3, 2);
    }
    text(g, words, ours ? 46 : 11, 10);
    pops.push({ node, wide, where, at: performance.now(), row: pops.length ? (pops[pops.length - 1].row + 1) % POP_LIMIT : 0 });
    if (pops.length === 1) nextFrame(movePops);
  };
  function movePops() {
    const now = performance.now(), canvas = document.querySelector('canvas'), view = window.__brb.view;
    pops = pops.filter((p) => {
      const age = now - p.at;
      if (age < POP_TIME && canvas && view && !paused) {
        let spot = p.spot || { x: view.x + view.w / 2, y: view.y + view.h / 3 };
        try { spot = p.spot = p.where(); } catch (e) { /* he is gone: stay where he was */ }
        const w = p.wide / 2, rise = Math.min(age / 120, 1) * 10;
        const x = clampTo((spot.x - view.x) * 480 / view.w - w / 2, 4, 476 - w);
        const y = clampTo((spot.y - view.y) * 270 / view.h - 42 - rise - p.row * 21, 20, 245);
        p.node.style.opacity = age > POP_TIME - 250 ? (POP_TIME - age) / 250 : 1;
        place(p.node, canvas, x, y, w, 19, true);
        return true;
      }
      if (paused && age < POP_TIME) { p.node.style.display = 'none'; return true; }
      p.node.style.display = 'none';
      freePops.push(p.node);
      return false;
    });
    if (pops.length) nextFrame(movePops);
  }
  const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));


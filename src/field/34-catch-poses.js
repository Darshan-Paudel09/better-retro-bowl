  // How the badge catches look. MOSS: the game's own leap with the ball overhead, but much higher, over the defender.
  // ONE HAND: leaning back, one arm out, ball in the hand. The game has no art for it, so it is drawn
  // here pixel by pixel from the colours of the sprite he is wearing, which keeps his team's uniform.
  // a ball, b sleeves and arms, c helmet, d its shade, e and f facemask and gloves, g shirt, h and i pants, j l socks, k shoes
  const REACHING = [
    '.aa.................',
    'aaaa................',
    'aaaabb..............',
    '.aabbbb.............',
    '.....bbbccc.........',
    '......bbcccc........',
    '.......ccccde.......',
    '........ccbbe.......',
    '........gbgg.bb.....',
    '........gggggbbbb...',
    '.........gggggg.bb..',
    '..........gggggh....',
    '...........gghhhh...',
    '............hhhhhii.',
    '.............hhiihhj',
    '..............hhi.jl',
    '...............hhjkk',
    '................jlk.',
    '................kk..',
  ];
  const HIPS = [13, 19];                  // the spot in the drawing that sits where his feet were
  const INKS = {
    a: [76, 28, 16], b: [0, 0, 252], c: [252, 0, 0], d: [128, 0, 0], e: [156, 156, 156], g: [128, 128, 252],
    h: [252, 0, 252], i: [0, 0, 128], j: [0, 128, 0], k: [252, 252, 0], l: [0, 252, 0],
  };
  const REACH_TIME = 650, HOP = 9;        // ms it lasts, and px he rises
  const MOSS_TIME = 750, MOSS_HOP = 26;
  function installOneHand(N, hooks) {
    const mod = window.__brb, S = mod && mod.sprites && mod.sprites();
    if (!S || !hooks.setAnim) { console.warn('[brb] sprites not found: one handed catches look normal'); return; }
    // The drawing as rows of one colour: [ink, x, y, width].
    const rows = [];
    REACHING.forEach((line, y) => { for (const m of line.matchAll(/([a-z])\1*/g)) rows.push([m[1], m.index, y, m[0].length]); });
    const inks = new Map();
    const inksOf = (sprite) => {                       // where each colour is found in this sprite
      if (inks.has(sprite)) return inks.get(sprite);
      const found = {};
      let loaded = false;
      for (let n = 0; n < 6; n++) {
        const p = S.pixels(sprite, n);
        if (p.data.length) loaded = true;
        for (let i = 0; i < p.data.length; i += 4) {
          if (p.data[i + 3] < 200) continue;
          for (const ink in INKS) {
            if (!found[ink] && INKS[ink].every((v, c) => Math.abs(v - p.data[i + c]) <= NEAR)) found[ink] = [n, p.x + i / 4 % p.w, p.y + Math.floor(i / 4 / p.w)];
          }
        }
      }
      if (loaded) inks.set(sprite, found);
      return found;
    };
    // Every catch is a leap to the game, so he slows for a moment and then runs on.
    const rise = (p, moss) => {
      if (CAN_MOVE.includes(p[N.anim]) || p[N.anim] === LEAP) window[hooks.setAnim](p, p, LEAP);
      p.brbReach = performance.now();
      p.brbMoss = moss;
    };
    mod.oneHand = (p) => rise(p, false);
    mod.moss = (p) => rise(p, true);
    mod.reachOf = (p) => {                              // how far through it he is, or null
      if (!p.brbReach) return null;
      const t = (performance.now() - p.brbReach) / (p.brbMoss ? MOSS_TIME : REACH_TIME);
      if (t >= 1 || p[N.anim] === 4) { p.brbReach = 0; return null; }
      return { t, sprite: p[N.sprite_index], moss: p.brbMoss };
    };
    const whole = window[S.draw];
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      const replay = self && mod.replaying && mod.replaying();
      const reach = !self ? null : replay ? mod.replayedReach(self) : self.brbReach ? mod.reachOf(self) : null;
      if (!reach || sprite !== reach.sprite) return whole.apply(this, arguments);
      if (reach.moss) return whole.call(this, self, sprite, frame, x, y - Math.sin(reach.t * Math.PI) * MOSS_HOP, sx, sy, angle, colour, alpha);
      try {
        const found = inksOf(sprite), up = y - Math.sin(reach.t * Math.PI) * HOP, feet = S.feet(sprite);
        if (!found.g || !found.c) return whole.apply(this, arguments);
        const scale = Math.abs(sx), downfield = hooks.match()[N.drivedir] > 0;     // he reaches away from the QB
        for (const [ink, left, top, wide] of rows) {
          const at = found[ink] || (ink === 'a' ? null : found.g);
          if (at) S.block(self, sprite, at[0], at[1], at[2], x + (downfield ? HIPS[0] - left - wide : left - HIPS[0]) * scale, up + (top - HIPS[1]) * sy + feet * sy, wide * scale, sy, alpha);
        }
        return undefined;
      } catch (e) { return whole.apply(this, arguments); }
    };
  }


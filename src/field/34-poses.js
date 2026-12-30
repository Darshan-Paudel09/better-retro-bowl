  // How the big moments look: the badge catches, a pass swatted away, a tackler run over, a sack slipped, a burst, a deep run.
  // The game has no art for these, so they are drawn here pixel by pixel from the colours of the sprite the player is
  // wearing, which keeps his team's uniform. Only the looks: nothing here changes a play.
  // a ball, b skin, c helmet, d its shade, e facemask and gloves, g shirt, h and i pants, j l socks, k shoes
  // Everyone faces right, except in REACH.
  const REACH = [
    '.aa.................', 'aaaa................', 'aaaabb..............', '.aabbbb.............', '.....bbbccc.........',
    '......bbcccc........', '.......ccccde.......', '........ccbbe.......', '........gbgg.bb.....', '........gggggbbbb...',
    '.........gggggg.bb..', '..........gggggh....', '...........gghhhh...', '............hhhhhii.', '.............hhiihhj',
    '..............hhi.jl', '...............hhjkk', '................jlk.', '................kk..'];
  const MOSS_REACH = [                    // goes up over the defender with one hand
    '.........aa..', '........aaaa.', '.......baaaa.', '......bbbaa..', '......bb.....',
    '.....bbb.....', '.....bccc....', '....bcdccc...', '.bb.bbccbb...', '..bbb.ccceb..',
    '...bbggcbee..', '....ggggg....', '....gggg.....', '....gggg.....', '....hggg.....',
    '....hhhhh....', '...hhhhihh...', '..hhh..hhi...', '.jih....jj...', '.jl.....ll...',
    'kl......kkk..', '.k...........'];
  const MOSS_SNAG = [                     // the other hand gets there
    '........aa...', '.......aaaa..', '......baaaa..', '.....bbbaab..', '.....bb..bb..',
    '....bb...bb..', '....bbccbb...', '....bcdccc...', '....bbccbb...', '.....ccceb...',
    '.....ggcbee..', '....ggggg....', '....gggg.....', '....gggg.....', '....hggg.....',
    '....hhhhh....', '...hhhhihh...', '..hhh..hhi...', '.jih....jj...', '.jl.....ll...',
    'kl......kkk..', '.k...........'];
  const MOSS_TUCK = [                     // pulls it in on the way down
    '.....ccc.....', '....cdccc....', '....ccbb.....', '....cceb.....', '...ggcbee....',
    '..ggggaaa....', '..gbbgaaaa...', '..gbbbbaabb..', '...gbbbbbb...', '...gggg......',
    '...hhhhhh....', '..hhhihhhh...', '..hih..hih...', '..jj...jj....', '.kll...ll....',
    '.kk....kkk...'];
  const MOSS_LAND = [                     // and lands low
    '......ccc....', '.....cdccc...', '.....ccbb....', '.....cceb....', '...gggcbee...',
    '..ggggaaa....', '..gbbgaaaa...', '..gbbbbaabb..', '..hggbbbb....', '.hhhhhhh.....',
    '.hhihhhhh....', '.jjh...hih...', '.ll....jj....', '.kkk...kkk...'];
  const SWAT_UP = [                       // the arm goes up
    '...........bb...', '...........bbb..', '..........bbb...', '.....ccc..bb....', '....cdccc.bb....', '....ccbb.bbb....',
    '....cceb.bb.....', '...ggcbeeb......', '..ggggggg.......', '.bbgggggg.......', 'bb.ggggg........', 'b..ggggg........',
    '...hhgg.........', '..hhhhhh........', '.hhih.hhh.......', 'jih....ihj......', 'jl......jl......', 'kk......kkk.....'];
  const SWAT_DOWN = [                     // and slaps it into the ground
    '......ccc.......', '.....cdccc......', '.....ccbb.......', '.....cceb.......', '...gggcbee......', '..ggggggbb......',
    '.bbgggg.bbbb....', 'bb.gggg...bbb...', 'b..gggg....bbb..', '...gggg.....bb..', '...hhgg.....bb..', '..hhhhhh........',
    '.hhih.ihh.......', 'jih....ihj......', 'jl......jl......', 'kk......kkk.....'];
  const LOWERED = [                       // shoulder down, head behind it, the ball tucked away
    '..........ccc...', '......gggcccdc..', '....gggggcccccc.', '...gggggggccbbe.', '...ggg?gggbbbee.', '..gggbbbbgggg...',
    '..hggbbbbbgg....', '..hhgaabbb......', '.hhhhaaab.......', '.hih.aa.........', 'hih.hhhh........', 'jj....hihj......',
    'll.....ijl......', 'kk......kkk.....'];
  const THROUGH = [                       // throws him off with the forearm, then high steps away
    ['........ccc.....', '.......cdccc....', '.......ccbb..bb.', '.......cceb.bbb.', '.....gggcbebbb..', '....gggggggbb...', '...gggggggg.....', '..bggggg........', '..baabgg........', '...aahhh........', '...hhhhhhhh.....', '..hhhh.hhhih....', '.hhi.....ihj....', 'ihj.......jl....', 'jl........kkk...', 'kk..............'],
    ['.........ccc....', '........cdccc...', '........ccbb....', '........cceb....', '......gggcbee...', '.....ggggggg....', '....ggggggbbb...', '....ggggg.aabb..', '....ggggg.aaa...', '....hhgg........', '....hhhhhhh.....', '....hhhhhhih....', '...hhh...ihj....', '...hih...jl.....', '...jj....kkk....', '...ll...........', '...kkk..........']];
  const BLOWN = [                         // off his feet and on his back
    '.............kk.', '............jlk.', '...........jj.kk', '..........ih.jlk', '.ccc.....hhiij..', 'cdccc..gghhhh...',
    'ccbb.gggggh.....', 'cceb?gggg.......', 'gcbeegggb.......', '...bbbb.bb......', '..bb.....bb.....', '..b.......b.....'];
  const turned = (art) => [...art[0]].map((_, n) => art.map((line) => line[line.length - 1 - n]).join(''));      // a quarter turn backwards
  const TUMBLE = [BLOWN];                 // heels over head
  while (TUMBLE.length < 4) TUMBLE.push(turned(TUMBLE[TUMBLE.length - 1]));
  const IMPACT = [                        // the flash where a TRUCK hits
    ['..w..', '.wyw.', 'wyyyw', '.wyw.', '..w..'],
    ['.....w.....', '.w...y...w.', '..y..y..y..', '...ywwwy...', '...wwwww...', 'wyywwwwwyyw', '...wwwww...', '...ywwwy...', '..y..y..y..', '.w...y...w.', '.....w.....'],
    ['w.....y.....w', '.y.........y.', '.............', '...w.....w...', '.............', 'y...........y', '.............', '...w.....w...', '.............', '.y.........y.', 'w.....y.....w']];
  const INKS = {
    a: [76, 28, 16], b: [0, 0, 252], c: [252, 0, 0], d: [128, 0, 0], e: [156, 156, 156], g: [128, 128, 252],
    h: [252, 0, 252], i: [0, 0, 128], j: [0, 128, 0], k: [252, 252, 0], l: [0, 252, 0],
  };
  const arc = (high) => (t) => Math.sin(t * Math.PI) * high;
  // time: ms. art: what is drawn at t, 0 to 1. up: how many px he is off the ground. middle: the column that sits on his spot.
  const POSES = {
    reach: { time: 650, art: () => REACH, up: arc(9), middle: 13 },
    fall: { time: 450, art: () => REACH, up: arc(9), middle: 13 },         // the same catch, and then the game shows him land
    moss: { time: 850, art: (t) => (t < 0.38 ? MOSS_REACH : t < 0.56 ? MOSS_SNAG : t < 0.86 ? MOSS_TUCK : MOSS_LAND), up: (t) => (t < 0.86 ? Math.sin(t / 0.86 * Math.PI) ** 0.7 * 28 : 0), middle: 6 },
    swat: { time: 520, art: (t) => (t < 0.38 ? SWAT_UP : SWAT_DOWN), up: (t) => (t < 0.7 ? Math.sin(t / 0.7 * Math.PI) * 13 : 0), middle: 6 },
    truck: { time: 760, art: (t) => (t < 0.32 ? LOWERED : THROUGH[t < 0.66 ? 0 : 1]), up: () => 0, middle: 7 },
    hit: { time: 280, art: () => LOWERED, up: () => 0, middle: 7 },
    blown: { time: 420, art: () => BLOWN, up: arc(15), middle: 8 },
    tumble: { time: 800, art: (t) => TUMBLE[Math.min(4, Math.floor(t / 0.17)) % 4], up: (t) => (t < 0.75 ? Math.sin(t / 0.75 * Math.PI) * 30 : Math.sin((t - 0.75) * 4 * Math.PI) * 5), middle: 7 },      // and one bounce
    spin: { time: 420 },
    dash: { time: 90 },
    blaze: { time: 90 },
  };
  const KNOCKED = 22, TRUCKED = 40;       // px a man who is run over lands farther back, and by a TRUCK
  const TURNS = 2;                        // of a spin
  // What a badge leaves behind him while it makes him faster: a few small bolts for BURST, a few small flames for DEEP THREAT. r o y w: red to white.
  const TRAILS = {
    dash: [['...............yy...', '..............yy....', '.............yyyy...', '......yy.......y....', '.....yy.......y.....', '....yyyy............', '......y........yy...', '.....y........yy....', '.............yyyy...', '.yy............y....', 'yyyy..........y.....', '.y..................'],
      ['.................yy.', '......yy........yy..', '.....yy........yyyy.', '....yyyy.........y..', '......y.........y...', '.....y..............', '............yy......', '...........yy.......', '..yy......yyyy......', '.yy.........y.......', 'yyyy.......y........', '..y.................'],
      ['..........yy........', '.........yy.........', '........yyyy........', '..yy......y.....yy..', '.yy......y.....yy...', 'yyyy..........yyyy..', '..y.............y...', '.y.............y....', '.........yy.........', '........yy..........', '.......yyyy.........', '.........y..........']],
    blaze: [['...............r..', '..............rr..', '........r.....ror.', '.......rr....rooor', '.r.....ror...royor', 'rrr...royor..oyyo.'],
      ['.............r....', '..............rr..', '.......r.....roor.', '.......rr....roor.', '..r...roor..royyor', '.rr...oyyo...oyyo.'],
      ['................r.', '..............r...', '.........r...rror.', '.......rr....roor.', '.r.....oor..roooor', 'rro...royo...oyyo.']],
  };
  const GLOW = { r: [224, 46, 40], o: [254, 146, 30], y: [255, 231, 62], w: [255, 255, 255] }, FLICKER = 90, SEE_THROUGH = 0.9;      // and ms until it changes
  function installPoses(N, hooks) {
    const mod = window.__brb, S = mod && mod.sprites && mod.sprites();
    if (!S || !hooks.setAnim) { console.warn('[brb] sprites not found: big plays look normal'); return; }
    // A drawing as rows of one colour: [ink, x, y, width].
    const cut = new Map();
    const rowsOf = (art) => {
      if (!cut.has(art)) cut.set(art, art.flatMap((line, y) => [...line.matchAll(/([a-z])\1*/g)].map((m) => [m[1], m.index, y, m[0].length])));
      return cut.get(art);
    };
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
    // Most sprites have no ball in them, so its brown comes from one that does.
    let ball;
    const ballInk = () => {
      for (let id = 0; id < 120 && !ball; id++) {
        try { const found = S.count(id) < 7 && S.height(id) < 40 ? inksOf(id) : {}; if (found.a && found.c && found.g) ball = [id, ...found.a]; } catch (e) { /* no such sprite */ }
      }
      return ball || (ball = null);
    };
    // The game's team colours leave no way to paint over a player in a colour of our own, only with pixels it has. The nearest
    // one to each GLOW is looked for bit by bit, from when a game starts.
    const glow = {}, CLOSE = 45;
    let looked = 0, looking = 0;
    const lookOn = () => {
      for (const end = looked + 12; looked < end; looked++) {
        try {
          if (!S.count(looked) || S.height(looked) > 140) continue;
          const p = S.pixels(looked, 0);
          for (let i = 0; i < p.data.length; i += 4) {
            if (p.data[i + 3] < 250) continue;
            for (const ink in GLOW) {
              const off = Math.max(...GLOW[ink].map((v, c) => Math.abs(v - p.data[i + c])));
              if (off < (glow[ink] ? glow[ink].off : CLOSE)) glow[ink] = { off, at: [looked, 0, p.x + i / 4 % p.w, p.y + Math.floor(i / 4 / p.w)] };
            }
          }
        } catch (e) { /* no such sprite */ }
      }
      if (looked > 900) { clearInterval(looking); console.log('[brb] trail colours', Object.keys(glow).join(' ')); }
    };
    const strike = (p, kind, more) => { p.brbPose = { kind, at: performance.now(), ...more }; };
    // Every catch and swat is a leap to the game, so he slows for a moment and then runs on.
    const rise = (p, kind) => {
      if (CAN_MOVE.includes(p[N.anim]) || p[N.anim] === LEAP) window[hooks.setAnim](p, p, LEAP);
      strike(p, kind);
    };
    mod.oneHand = (p, falls) => (falls ? strike(p, 'fall') : rise(p, 'reach'));
    mod.moss = (p) => rise(p, 'moss');
    mod.swat = (p) => rise(p, 'swat');
    mod.spin = (p) => strike(p, 'spin');
    const trail = (kind) => (p) => { if (!p.brbPose || TRAILS[p.brbPose.kind]) strike(p, kind); };
    mod.dash = trail('dash');
    mod.blaze = trail('blaze');
    // He runs into a man who is already going down. The man lands a yard back, and is shown flying there.
    mod.runOver = (p, man, carrier) => {
      const far = carrier ? TRUCKED : KNOCKED;
      strike(p, carrier ? 'truck' : 'hit');
      if (!man || man === p) return;
      const vx = p[N.hspeed] || 0, vy = p[N.vspeed] || 0, speed = Math.hypot(vx, vy);
      const [dx, dy] = speed > 0.2 ? [vx / speed * far, vy / speed * far] : [Math.sign(man.x - p.x || 1) * far, 0];
      man.x += dx;
      man.y = clamp(man.y + dy, 125, 475);
      strike(man, carrier ? 'tumble' : 'blown', { dx, dy, face: dx > 0 ? -1 : 1 });
    };
    mod.reachOf = (p) => {                              // what he is in the middle of and how far through it, or null
      const pose = p.brbPose;
      if (!pose) return null;
      const t = (performance.now() - pose.at) / POSES[pose.kind].time;
      if (t >= 1 || (p[N.anim] === ANIM_DOWN && !['blown', 'tumble'].includes(pose.kind))) { p.brbPose = null; return null; }
      return { t, sprite: p[N.sprite_index], kind: pose.kind, dx: pose.dx, dy: pose.dy, face: pose.face };
    };
    const whole = window[S.draw];
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      if (!looking && self && self[N.pmap] !== undefined && self[N.offense] !== undefined) looking = setInterval(lookOn, 40);
      const replay = self && mod.replaying && mod.replaying();
      const pose = !self ? null : replay ? mod.replayedReach(self) : self.brbPose ? mod.reachOf(self) : null;
      if (!pose || sprite !== pose.sprite || !POSES[pose.kind]) return whole.apply(this, arguments);
      const { t, kind } = pose, how = POSES[kind];
      if (kind === 'spin') return whole.call(this, self, sprite, frame, x, y, sx * Math.cos(t * TURNS * 2 * Math.PI), sy, angle, colour, alpha);
      if (TRAILS[kind]) {
        const art = TRAILS[kind][Math.floor(performance.now() / FLICKER) % TRAILS[kind].length], big = Math.abs(sx), wide = art[0].length;
        const top = y + S.feet(sprite) * sy - art.length * sy;
        for (const [ink, at, row, long] of rowsOf(art)) {
          if (glow[ink]) S.block(self, ...glow[ink].at, sx > 0 ? x + (at - wide - 2) * big : x + (2 + wide - at - long) * big, top + row * sy, long * big, sy, alpha * SEE_THROUGH);
        }
        return whole.apply(this, arguments);
      }
      try {
        const found = inksOf(sprite), art = how.art(t), tall = art.length;
        if (!found.g || !found.c) return whole.apply(this, arguments);
        const scale = Math.abs(sx);
        // He reaches away from the QB, or the way he falls. In the rest he looks the way he is going.
        const face = kind === 'reach' ? (hooks.match()[N.drivedir] > 0 ? -1 : 1) : kind === 'fall' ? -Math.sign(sx) || 1 : pose.face || Math.sign(sx) || 1;
        const left = x - (pose.dx || 0) * (1 - t), foot = y - (pose.dy || 0) * (1 - t) - how.up(t) + S.feet(sprite) * sy;
        for (const [ink, at, top, wide] of rowsOf(art)) {
          const from = found[ink], px = left + (face > 0 ? at - how.middle : how.middle - at - wide) * scale, py = foot + (top - tall) * sy;
          if (from || ink !== 'a') S.block(self, sprite, ...(from || found.g), px, py, wide * scale, sy, alpha);
          else if (ballInk()) S.block(self, ...ball, px, py, wide * scale, sy, alpha);
        }
        if (kind === 'truck' && t < 0.3) {
          const flash = IMPACT[Math.floor(t * 10)], half = flash[0].length / 2;
          for (const [ink, at, top, wide] of rowsOf(flash)) if (glow[ink]) S.block(self, ...glow[ink].at, x + (face * 11 + at - half) * scale, foot + (top - 9 - flash.length / 2) * sy, wide * scale, sy, alpha);
        }
        return undefined;
      } catch (e) { return whole.apply(this, arguments); }
    };
  }

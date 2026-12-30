
  // LEGEND: the level above Extreme, one more click on the game's difficulty button when the option is on. It runs on top
  // of the game's Extreme setting: a quicker defense, tighter coverage, a pocket that breaks down sooner (20-plays.js),
  // and many more broken up passes (27-catching.js). The defense also learns during a game: it doubles the receiver you
  // keep throwing to, and its linebackers jump the run if you run a lot. The other team scores as much as on Extreme.
  const EXTREME = 4;
  const QUICKER = { 6: 1.24, 7: 1.2, 8: 1.12, 9: 1.12 };      // defensive line, linebackers, backs
  // A kickoff coming back to you: how much quicker they get there, and how much stronger they are against blocks and your runner.
  const RETURN = 3, COVERAGE = 1.16, GUNNER = 12, SHED = 1.3;
  const OUTSIDE = 55, CLOSE_IN = 110;                            // px: how far outside you the end men stay, and until how close
  // The spy: a spare linebacker who sits short and mirrors your quarterback. How often there is one, how often he blitzes
  // late, when (ms after the snap), and how deep he sits (px).
  const SPY = 0.45, LATE_BLITZ = 0.55, BLITZ_FROM = 900, BLITZ_FOR = 1100, SPY_DEEP = 80;
  const LEGEND_HOLD = 2000;                                      // ms the pocket holds, instead of 3500
  const TRAIL = 22;                                              // px: he stays this close to his man. Any closer and nobody ever gets open
  const REMATCH = 150, SWITCH = 40;                              // ms between looks at who covers whom, and px a new man has to be closer by
  const LAST_RESORT = { 7: 60, 9: 60 };                          // px a linebacker or safety counts as farther away than a corner
  // Steps of a drive you don't play, as the game numbers them.
  const NEW_SPOT = 2, SERIES = 4, LOST_IT = 8, SCORED = 9, STOPPED = 23;
  const BEAT_A_DEFENDER = [19, 20, 21];                          // these add the gain themselves

  const FAVORITE = 0.4, ENOUGH = 3, FORGET = 0.85;               // his share of your throws, after how many, and how fast old plays fade
  const RUN_HEAVY = 0.55, RUN_READ = 1.15;                            // share of runs that has the linebackers jumping it, and how much quicker
  const OVER_THE_TOP = 40;                                       // px: the second man plays this far past your favorite
  const POCKET_WIDE = 75;                                        // px from the middle: past this the quarterback is out of the pocket
  const CAN_CATCH = [2, 3, 4];                                    // backs, tight ends, receivers
  const LEVEL_INFO = 'LEGEND goes past EXTREME, with a faster defense that learns who you throw to and how often you run.';
  const LEVEL_RED = 0x261fd6;                                    // blue, green, red

  // Which career this is: the save slot, plus two numbers the game picks when a career starts. null if none is loaded. Those
  // numbers come up again every dozen careers or so, so its players and coaches settle it (sameCareer in 00-settings.js).
  function peopleOf(N, team, game) {
    const out = [];
    for (const list of [game[N.roster], game[N.stafflist]]) {
      for (let i = 0; i < 80; i++) {
        let map;
        try { map = window[team.at](list, i); } catch (e) { break; }
        if (!(map >= 0)) break;
        out.push(['fname', 'lname', 'randnum'].map((key) => window[team.read](map, key)).join(' '));
      }
    }
    return out;
  }
  function careerId(N, team, game) {
    if (!game || !(game[N.map_options] >= 0) || !(game[N.roster] >= 0)) return null;
    const people = peopleOf(N, team, game);
    if (!people.length) return null;
    return window.__brb.sameCareer([Number(window[team.read](game[N.map_options], 'saveslot')) || 1, game[N.start_year], game[N.year_stagger]].join('|'), Number(game[N.matchcount]) || 0, people);
  }

  function installLegend(N, hooks, team) {
    const mod = window.__brb || {};
    team.at = hooks.at;
    const ready = !!hooks.at && typeof N.stafflist === 'string' && !!mod.legends && !!team.read && ['map_options', 'start_year', 'year_stagger', 'matchcount', 'colour'].every((name) => typeof N[name] === 'string');
    if (!ready) console.warn('[brb] LEGEND not available: career details not found');
    const careerOf = (game) => (ready ? careerId(N, team, game) : null);
    mod.careerNow = () => { try { return careerOf(hooks.game()); } catch (e) { return null; } };      // for the options, which each career has its own of
    mod.gameNow = hooks.game;
    let known = false, knownAt = -1000;                          // asked many times a frame, so the answer is kept for a moment
    const picked = (game) => {
      const now = performance.now();
      if (now - knownAt < 250) return known;
      knownAt = now;
      const id = careerOf(game), last = id === null ? undefined : mod.legends()[id], played = Number(game[N.matchcount]) || 0;
      known = last !== undefined && played >= last;              // fewer games than before: a new career in the same slot
      if (known && played > last) mod.keepLegend(id, played);
      return known;
    };
    const pick = (game, yes) => {
      const id = careerOf(game);
      if (id === null) return false;
      mod.keepLegend(id, yes ? Number(game[N.matchcount]) || 0 : null);
      knownAt = -1000;
      return true;
    };
    // Loading or starting a career brings its own difficulty back, so put it on Extreme again whenever it matters.
    const active = () => {
      const game = on('legend') ? hooks.game() : null;
      if (!game || !picked(game)) return false;
      if (Number(game[N.op_difficulty]) !== EXTREME) game[N.op_difficulty] = EXTREME;
      return true;
    };
    // The game asks for these before every match and to show them. On Extreme every other team is 5 stars at both.
    for (const key of [hooks.offenseStars, hooks.defenseStars]) {
      const stars = key && window[key];
      if (stars) window[key] = function () { hooks.safe(active); return stars.apply(this, arguments); };
      else console.warn('[brb] team ratings not found: check that the difficulty is Extreme');
    }
    // Before a match, the other team's stars are red. The game draws the home team on the left and the away team on the right.
    const S = window.__brb && window.__brb.sprites && window.__brb.sprites();
    if (S && [N.c_offense, N.c_defense, N.team0, N.team1, N.myteam].every(Boolean)) {
      const draw = window[S.draw];
      // The mod's own stars, in the places of the game's.
      const drawLegend = (self, sprite, frame, x, y, sx, alpha, edge) => {
        const five = S.pixels(sprite, 10), way = Math.sign(sx), dot = Math.abs(sx) * 0.75, wide = 18 * dot;   // the most that fits between the rows, with outlines shared
        for (let i = 0; i < Math.ceil(frame / 2); i++) {
          const center = x + five.x * sx + way * (i + 0.5) * wide;
          for (const [px, py, n, colour] of (i * 2 + 1 === frame ? HALF_A_STAR : FULL_STAR)) {
            const left = sx > 0 ? px - 9.5 : 9.5 - px - n;
            S.fill(self, center + left * dot, y + (py - 9) * dot, n * dot, dot, colour === 'edge' ? edge : colour, alpha);
          }
        }
      };
      window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
        if (self && self[N.team0] !== undefined && sx && (colour === window.global[N.c_offense] || colour === window.global[N.c_defense]) && active()) {
          const mine = hooks.safe(() => self[sx > 0 ? N.team0 : N.team1] === hooks.game()[N.myteam], true);
          if (!mine) return hooks.safe(() => { drawLegend(self, sprite, frame, x, y, sx, alpha, colour === window.global[N.c_offense] ? STAR_EDGE.offense : STAR_EDGE.defense); return true; }, false)
            || draw.call(this, self, sprite, frame, x, y, sx, sy, angle, STAR_RED, alpha);
        }
        return draw.apply(this, arguments);
      };
    }
    // The level has to be Extreme before the game works out anyone's ratings.
    const setUp = hooks.setUpPlayer && window[hooks.setUpPlayer];
    if (setUp) window[hooks.setUpPlayer] = function () { hooks.safe(active); return setUp.apply(this, arguments); };
    hooks.after(hooks.setUpPlayer, (p) => {
      if (p[N.offense] !== false || !active()) return;
      const match = hooks.match(), kick = Number(match[N.kicking]);
      if (kick === RETURN || Number(match[N.down]) === 99) { p[N.my_accel] *= COVERAGE; p[N.strength] *= SHED; }
      else if (!kick) p[N.my_accel] *= QUICKER[p[N.position]] || 1;
    });

    // The game's difficulty button goes from Extreme back to the easiest level. With the option on, LEGEND comes between.
    let button = null, level = -1, plain;                        // the button on screen, what it showed, and its usual colour
    const showOptions = hooks.showOptions && window[hooks.showOptions];
    if (showOptions) window[hooks.showOptions] = function () {
      hooks.safe(() => {
        const game = hooks.game(), now = hooks.inst(hooks.levelText);
        if (now !== button) { button = now; plain = now[N.colour]; }                       // the screen has just opened
        else if (on('legend') && level === EXTREME && Number(game[N.op_difficulty]) === 0) {
          if (picked(game)) pick(game, false);
          else if (pick(game, true)) game[N.op_difficulty] = EXTREME;
        } else if (!on('legend') && level >= 0 && Number(game[N.op_difficulty]) !== level) pick(game, false);
      });
      const result = showOptions.apply(this, arguments);
      hooks.safe(() => {
        const legend = active();
        level = Number(hooks.game()[N.op_difficulty]);
        if (legend) button[N.text] = 'LEGEND';
        button[N.colour] = legend ? LEVEL_RED : plain;
      });
      return result;
    };
    // Switching the option on or off changes what the button can say.
    mod.showLevel = () => hooks.safe(() => { const game = hooks.game(); if (showOptions) window[hooks.showOptions](game, game); });

    // How the weather hurts their drives.
    const slowed = () => {
      const sky = on('weather') && hooks.weather();
      if (!sky) return 0;
      return ({ 1: 0.15, 2: 0.18 }[Number(sky[N.type])] || 0) + (sky[N.wind] > 5 ? 0.05 : 0);
    };
    const original = hooks.drive && window[hooks.drive];
    if (original) window[hooks.drive] = function (match) {
      const spot = match[N.scrimmage], step = Number(match[N.comm_stage]);
      const them = Number(match[N.possession]) !== Number(match[N.human_team]);
      const result = original.apply(this, arguments);
      hooks.safe(() => {
        if (!them || Number(match[N.possession]) === Number(match[N.human_team])) return;
        const rough = slowed();
        if (rough && step === SERIES) series(match, spot, rough);
      });
      return result;
    };
    function series(match, spot, rough) {
      const end = Number(match[N.comm_stage]);
      if (![NEW_SPOT, SCORED, ...BEAT_A_DEFENDER].includes(end) || Math.random() >= rough) return;
      match[N.scrimmage] = spot;                                 // the weather stopped them
      match[N.comm_stage] = Math.random() < 0.15 ? LOST_IT : STOPPED;
    }
    // What the defense has seen this game. Older plays count for less, so it can be fooled again.
    let seen = null, before = 0, play = null, watched = 0;
    const newPlay = () => ({ at: performance.now(), men: new Set(), defense: new Set(), run: false, thrown: false, target: null, near: Infinity, favorite: null, helper: null, matched: 0, spy: null, sneaky: Math.random() < SPY, hunting: false,
      blitzAt: Math.random() < LATE_BLITZ ? performance.now() + BLITZ_FROM + Math.random() * BLITZ_FOR : Infinity, on: new Map() });
    const share = (counts, key) => { const all = Object.values(counts).reduce((a, b) => a + b, 0); return all ? (counts[key] || 0) / all : 0; };
    function remember(counts, key) {
      for (const k of Object.keys(counts)) counts[k] *= FORGET;
      counts[key] = (counts[key] || 0) + 1;
    }
    const keyOf = (p) => (p[N.pmap] >= 0 ? p[N.pmap] : `spot ${p[N.inum]}`);      // receivers who aren't on your roster have no record
    function watch() {                                           // every step, before anyone moves
      const match = hooks.match(), state = Number(hooks.ball()[N.state]);
      if (!seen || seen.match !== match) { seen = { match, targets: {}, calls: {}, throws: 0, plays: 0 }; play = null; before = -1; }
      const now = performance.now();
      if (now - watched > 700) before = -1;                      // after a sack the next play starts in the same state: it is still a new one
      watched = now;
      if (state === before) return;
      if (play && before === BALL_IN_AIR && play.target !== null) { remember(seen.targets, play.target); seen.throws++; }
      if (state === BALL_WITH_QB) play = newPlay();
      else if (play && state === BALL_HANDOFF) play.run = true;
      else if (play && state === BALL_IN_AIR) play.thrown = true;
      if (play && !play.counted && (play.thrown || play.run)) { play.counted = true; remember(seen.calls, play.run ? 'run' : 'pass'); seen.plays++; }
      before = state;
    }
    // One of your receivers or backs is about to move.
    function receiver(p) {
      if (!CAN_CATCH.includes(Number(p[N.position])) || p[N.te_blocking] || !active()) return;
      watch();
      if (!play) return;
      play.men.add(p);
      if (before === BALL_IN_AIR && p[N.bouncedist] < play.near) { play.near = p[N.bouncedist]; play.target = keyOf(p); }
    }
    // Who covers whom. The game sends each defender to whoever is closest, so two can take the same man and leave another
    // alone. Here every receiver gets a man of his own, the shortest runs in total. Only then does a spare one double your favorite.
    function match(field) {
      const now = performance.now();
      if (now - play.matched < REMATCH) return;
      play.matched = now;
      const upfield = (p) => (p.x - field[N.x_scrim]) * field[N.drivedir];
      const blitz = Number(field[N.defensive_cover]) === 0;       // the linebackers are rushing
      const men = [...play.men].filter((p) => !p[N.te_blocking] && (Number(p[N.position]) !== POS_RB || upfield(p) > 0 || Math.abs(p.y - field[N.y_scrim]) > POCKET_WIDE)).slice(0, 6);
      const able = [...play.defense].filter((d) => { const job = Number(d[N.position]); return job >= (blitz ? 8 : 7) && job <= 9 && CAN_MOVE.includes(d[N.anim]); }).slice(0, 8);
      // A spy only when there is a man to spare for it.
      if (play.sneaky && blitz) play.sneaky = false;
      if (play.sneaky && !play.spy && able.length > men.length && now - play.at > 60) {      // by now everyone has been counted
        const middle = (d) => Math.abs(d.y - field[N.y_scrim]);
        play.spy = able.filter((d) => Number(d[N.position]) === 7).reduce((a, b) => (a && middle(a) <= middle(b) ? a : b), null);
      }
      const free = able.filter((d) => d !== play.spy);
      const cost = men.map((p) => free.map((d) => {
        const run = Math.hypot(p.x - d.x, p.y - d.y) + (LAST_RESORT[d[N.position]] || 0) - (play.on.get(d) === p ? SWITCH : 0);
        return Math.max(run, 1) ** 1.5;                          // one very long run is worse than two short ones
      }));
      // Best set for the first so many men, by which defenders are taken. A man nobody is left for costs a lot.
      let sets = new Map([[0, { sum: 0, who: [] }]]);
      men.forEach((p, m) => {
        const next = new Map();
        const offer = (taken, sum, who) => { const old = next.get(taken); if (!old || sum < old.sum) next.set(taken, { sum, who }); };
        for (const [taken, { sum, who }] of sets) {
          if (men.length > free.length) offer(taken, sum + 1e6, [...who, -1]);
          free.forEach((d, i) => { if (!(taken & (1 << i))) offer(taken | (1 << i), sum + cost[m][i], [...who, i]); });
        }
        sets = next;
      });
      const best = [...sets.values()].reduce((a, b) => (b.sum < a.sum ? b : a));
      play.on = new Map(best.who.flatMap((i, m) => (i < 0 ? [] : [[free[i], men[m]]])));
      play.favorite = seen.throws < ENOUGH ? null : men.find((p) => share(seen.targets, keyOf(p)) >= FAVORITE) || null;
      const spare = play.favorite ? free.filter((d) => !play.on.has(d) && Number(d[N.position]) >= 8) : [];
      const far = (d) => Math.hypot(d.x - play.favorite.x, d.y - play.favorite.y) - (d === play.helper ? SWITCH : 0);
      play.helper = spare.length ? spare.reduce((a, b) => (far(b) < far(a) ? b : a)) : null;
    }
    const toward = (d, x, y) => { d[N.jdir] = Math.atan2(d.y - y, x - d.x) * 180 / Math.PI; d[N.jforce] = 1; };
    const passer = () => { const ball = hooks.ball(), qb = ball[N.holder] > 0 ? hooks.inst(ball[N.holder]) : null; return qb && Number(qb[N.position]) === POS_QB ? qb : null; };
    const running = (qb, field) => (field[N.x_scrim] - qb.x) * field[N.drivedir] <= 6 || Math.abs(qb.y - field[N.y_scrim]) >= POCKET_WIDE;
    // The spy waits in the short middle, straight across from the quarterback. Once he goes, he doesn't stop.
    function sneak(d, field) {
      const qb = passer();
      if (!qb) return false;
      if (!play.hunting) play.hunting = performance.now() > play.blitzAt || running(qb, field);
      if (play.hunting) { toward(d, qb.x + qb[N.hspeed] * 8, qb.y + qb[N.vspeed] * 8); return true; }
      const x = field[N.x_scrim] + field[N.drivedir] * SPY_DEEP, y = field[N.y_scrim] + (qb.y - field[N.y_scrim]) * 0.8;
      toward(d, x, y);
      const far = Math.hypot(x - d.x, y - d.y);
      d[N.jforce] = far < 6 ? 0 : clamp(far / 40, 0.15, 0.8);
      return true;
    }
    // Without a spy, the linebacker closest to a quarterback who has left the pocket goes after him.
    function spies(d, field) {
      if (play.sneaky && play.spy) return d === play.spy && sneak(d, field);
      if (play.sneaky && performance.now() - play.at < 200) return false;
      const qb = passer();
      if (!qb || !running(qb, field)) return false;
      const far = (p) => Math.hypot(p.x - qb.x, p.y - qb.y);
      for (const other of play.defense) if (other !== d && Number(other[N.position]) === 7 && CAN_MOVE.includes(other[N.anim]) && far(other) < far(d)) return false;
      play.spy = d;                                              // someone else has to take his man
      toward(d, qb.x + qb[N.hspeed] * 8, qb.y + qb[N.vspeed] * 8);
      return true;
    }
    // Your kickoff return. The game has everyone far away run straight down the field and then trail you, so one cut beats
    // them all. Here the end men keep you inside, and the others run to where you are going.
    let lanes = { at: 0, first: null, last: null };
    function coverKick(d) {
      const field = hooks.match();
      if (Number(field[N.down]) !== 99 || field[N.kicking] || Number(d[N.position]) !== GUNNER || !CAN_MOVE.includes(d[N.anim]) || !active()) return;
      const ball = hooks.ball(), runner = ball[N.holder] > 0 ? hooks.inst(ball[N.holder]) : null;
      if (!runner || runner[N.offense] === d[N.offense] || Number(field[N.possession]) !== Number(field[N.human_team])) return;
      const way = runner[N.facing], ahead = (p) => (p.x - runner.x) * way, now = performance.now();
      if (!lanes.men || now - lanes.at > 1000) lanes.men = new Set();
      lanes.men.add(d);
      if (now - lanes.at > 100) {
        const front = [...lanes.men].filter((p) => !p[N.dead] && ahead(p) > 0 && CAN_MOVE.includes(p[N.anim])).sort((a, b) => a.y - b.y);
        lanes = { at: now, men: new Set([d]), first: front[0], last: front[front.length - 1] };
      }
      const gap = Math.hypot(runner.x - d.x, runner.y - d.y), front = ahead(d);
      if (front < -10) return;                                   // you are past him: the game's own chase
      const x = runner.x + runner[N.hspeed] * clamp(gap / 6, 0, 45);
      let y = runner.y + runner[N.vspeed] * clamp(gap / 5, 0, 35);
      if (gap > CLOSE_IN && d === lanes.first) y = Math.min(y, runner.y) - OUTSIDE;
      else if (gap > CLOSE_IN && d === lanes.last) y = Math.max(y, runner.y) + OUTSIDE;
      toward(d, x, clamp(y, 150, 450));
    }
    // They expect a run: the linebackers get to the back sooner.
    function chase(d) {
      if (Number(d[N.position]) !== 7 || d[N.offense] !== false || !play || !play.run || !active()) return;
      if (seen.plays > ENOUGH && share(seen.calls, 'run') >= RUN_HEAVY) d[N.jforce] *= RUN_READ;
    }
    // The game's defenders ease off once they are near their man. Here they stay on him, and break on the ball.
    function cover(d) {
      const state = Number(hooks.ball()[N.state]);
      if ((state !== BALL_WITH_QB && state !== BALL_IN_AIR) || !active()) return;
      const field = hooks.match(), job = Number(d[N.position]);
      if (field[N.kicking]) return;
      watch();
      if (!play) return;
      play.defense.add(d);
      match(field);
      if (job < 7 || job > 9 || !CAN_MOVE.includes(d[N.anim])) return;
      if (state === BALL_WITH_QB) {
        if (job === 7 && spies(d, field)) return;
        if (d === play.spy && !play.sneaky) play.spy = null;
      } else if (d[N.bouncedist] < 100) {                        // the game has him going to the ball
        if (d[N.bouncedist] > 10) d[N.jforce] = Math.max(d[N.jforce], 0.9);
        return;
      }
      const star = play.favorite;
      if (d === play.helper && star && state === BALL_WITH_QB) {
        const x = star.x + star[N.hspeed] * 6 + field[N.drivedir] * OVER_THE_TOP, y = star.y + star[N.vspeed] * 6;
        if (Math.hypot(x - d.x, y - d.y) > 6) toward(d, x, y);
        return;
      }
      const his = play.on.get(d);
      if (his) {
        const gap = Math.hypot(his.x - d.x, his.y - d.y), ahead = clamp(gap / 5, 4, 20);     // from far away he heads him off
        if (gap > TRAIL) toward(d, his.x + his[N.hspeed] * ahead, his.y + his[N.vspeed] * ahead);
      } else if (job === 9 && state === BALL_WITH_QB) d[N.jforce] = Math.max(d[N.jforce], 0.45);          // a deep safety drops faster
    }
    // The name of the level in the corner of a replay.
    const words = hooks.words && window[hooks.words];
    if (words) window[hooks.words] = function (self, other, key) {
      const line = words.apply(this, arguments);
      if (key === 'info_Options_Difficulty' && on('legend')) return `${line}\n\n${LEVEL_INFO}`;       // the i next to the difficulty button
      return key === 'ui_Extreme' && hooks.safe(() => active() && Number(hooks.match()[N.state]) === REPLAYING, false) ? 'Legend' : line;
    };
    return { active, cover, receiver, chase, coverKick };
  }

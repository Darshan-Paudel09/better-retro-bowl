// Made by build.py from src/field/. Edit those files, not this one.
(function () {
  'use strict';

  // Distances are game pixels (about 20 = one yard upfield, 7 = one yard sideways).
  // depth: how far behind the line of scrimmage. width: how far from the center.
  const POCKET = {
    center:   { depth: 12, width: 0 },
    guard:    { depth: 16, width: 15 },
    tackle:   { depth: 30, width: 42 },
    tightEnd: { depth: 34, width: 56 },
  };
  const EDGE_RUSH_WIDTH = 64;    // how wide edge rushers run before turning the corner
  const CORNER = 25;             // they turn in once they are this close to the QB's depth
  const RIDE = { depth: 85, width: 52 };  // tackles and tight ends push a rusher upfield toward this spot, past the pocket
  const RIDE_SPEED = 0.5;        // px per tick
  const HOLD_TIME = 3500;        // ms after the snap that blockers can't be knocked down
  const OUTSIDE_RANGE = 60;      // tackles and tight ends pick up a rusher from this far
  const INSIDE_RANGE = 28;       // the center and guards stay in their lane
  // The game's line-up numbers: blocker type and side (-1 = top of the screen).
  const SLOTS = {
    3: ['center', 0], 4: ['guard', -1], 5: ['guard', 1], 6: ['tackle', -1],
    7: ['tackle', 1], 8: ['tightEnd', 1], 10: ['tightEnd', -1],
  };

  const POS_QB = 1, POS_TE = 3, POS_BLOCKER = 5, POS_LINE_RUSHER = 6;
  // 7 on 7: how long the center holds a blitzer (ms), and the blitzer's push before and after he gets free.
  const BLOCK_MIN = 1600, BLOCK_MAX = 2800, BLITZ_SPEED = 1, FREE_SPEED = 1.25, CONTACT = 18;
  const BALL_WITH_QB = 2;        // dropback / aiming
  const BALL_IN_AIR = 3;
  const NO_CONTACT = 100, BUMP = 150;   // on a pass: px past the line where defenders must leave receivers alone, and ms a bump lasts before that
  const BALL_CARRIED = 5, BALL_HANDOFF = 19, POS_RB = 2;
  const RUN_PUSH = 0.5;          // px per tick a run blocker drives his man
  const HOLE = 28;               // how far to each side of the running path defenders are driven
  const RUN_HOLD = 1200;         // ms after the handoff that run blockers can't be knocked down
  const LEAD_GUARD = 60;         // px: at the end of his path, a lead blocker takes on whoever comes this close before the handoff
  const LANE = 60, LANE_LINE = 18;   // px to each side of his path a man blocking next to the line takes someone, and a lineman
  const LEAD_REACH = 26, LEAD_SPEED = 1.3, LEAD_PUSH = 1.1, LEASH = 60;   // how close his big hit lands, his run at his man, his push on the next one, how far ahead he gets
  // Receivers and tight ends blocking for a run: their line-up numbers, how far away they pick a man (px; before the ball is
  // handed off or thrown too). hold: how long a block is sure to last (ms). push: px per tick he moves his man off the runner's path.
  // The line holds for RUN_HOLD and pushes with RUN_PUSH: keep these below that, and receivers below tight ends.
  const POS_WR = 4, STALKERS = [8, 9, 10, 11], STALK_RANGE = 280, STALK_EARLY = 150, NEXT_MAN = 110;      // NEXT_MAN: how far a receiver goes for someone else once his own man is done
  const STALK = { end: { hold: 950, push: 0.3 }, receiver: { hold: 600, push: 0.12 } };
  const BACKWARD = 0.85, SIDEWAYS = 0.92;   // throw power while the QB moves that way
  const ANIM_ENGAGED = 3, ANIM_DOWN = 4;
  const MAX_DRAG = 100;          // the game's longest pull back
  const CAN_MOVE = [0, 1, 2];    // idle, set, run
  const EDGE_SIDE = { 3: -1, 4: 1 };   // line-up numbers of the two outside rushers
  const NO_ROUTE = -4;
  const SNAP_TIME = 220;         // ms the ball takes from the center to the quarterback
  const END_ZONE = 150;          // how deep in the end zone receivers turn around (the back line is 200)
  const KICKOFF = 3, KICK_WIDE = 140;   // the kind of kick, and px from the middle a kickoff is aimed at most
  // A back or tight end with his route over: the room he wants, how far from there he goes (px), ms between looks, and how fast.
  const OPEN = 60, ROAM = 90, REPICK = 450, WORK_OPEN = 0.8;
  const DEEP_ROUTES = ['route_streak', 'route_post', 'route_corner'];
  const NAMES = [
    'holder', 'state', 'master_ball', 'position', 'inum', 'anim', 'tackling', 'jdir', 'jforce', 'my_route',
    'tackle_time', 'collsize', 'xtouch', 'ytouch', 'my_route_end_dir', 'x_scrim', 'y_scrim', 'drivedir',
    'tacklecount', 'defensive_cover', 'randyards', 'bouncedist',
    'my_throw_power', 'dragdist', 'qb_rushing', 'my_route_startx', 'my_route_starty', 'my_route_point',
    'down', 'yards', 'scrimmage', 'quarter', 'minutes', 'seconds', 'audibles',
    'zvel', 'offense', 'goalline_attack', 'my_route_name', 'bounce_x', 'kicking', 'height', 'myteam', 'playerteamindex',
    ...['home', 'away'].flatMap((side) => ['helmet', 'shirt', 'sleeve', 'pants', 'logo', 'stripe', 'socks1', 'socks2']
      .map((part) => `col_${part}_${side}`).concat(`col_pants_${side}_b`)),
  ];

  const log = (...a) => console.log('[brb]', ...a);
  const read = (o, k) => { try { return o[k]; } catch (e) { return undefined; } };
  const source = (fn) => { try { const text = Function.prototype.toString.call(fn); return READABLE() ? tidy(fn, text) : text; } catch (e) { return ''; } };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const on = (name) => !!window.__brb && window.__brb.on(name);


  // Many sites run a newer build that keeps the game's real names: functions are gml_Script_..., and a player's jforce is gmljforce.
  // It is the same code from the same compiler, only packed tighter. So the mod reads it as if it were written like the other build.
  const READABLE = () => typeof read(window, 'gml_Script_s_qb_run') === 'function';
  // What every GameMaker object has keeps its plain name.
  const BUILT_IN = new Set(['x', 'y', 'id', 'hspeed', 'vspeed', 'speed', 'direction', 'depth', 'visible', 'alarm', 'sprite_index', 'sprite_width',
    'sprite_height', 'image_index', 'image_speed', 'image_xscale', 'image_yscale', 'image_angle', 'image_alpha', 'image_blend', 'layer', 'object_index', 'get_mouse_x', 'get_mouse_y']);
  const readableNames = () => new Proxy({}, { get: (_, name) => (typeof name !== 'string' ? undefined : BUILT_IN.has(name) ? name : `gml${name}`) });

  // Functions some of these builds write differently, so their code can't be recognized: found by name instead.
  const BY_NAME = {
    kickIt: 'gml_Script_btn_match_kick', goForIt: 'gml_Script_btn_match_goforit', catching: 'gml_Script_s_check_ball_collision',
    setUpPlayer: 'gml_Script_s_set_skills_and_skin', teCount: 'gml_Script_s_count_players_onfield_by_position',
    offenseStars: 'gml_Script_s_get_team_offense', defenseStars: 'gml_Script_s_get_team_defense', drawSize: 'display_set_gui_size',
  };
  const named = (...names) => (READABLE() ? names.find((name) => typeof read(window, name) === 'function') : undefined);
  const findStarter = () => named('gml_Script_s_get_player_by_position_from_roster', 'gml_Script_s_get_player_by_position');   // the newest one also wants the roster, last

  // The text of a function, spaced like the other build. Strings stay as they are.
  const PARTS = /("(?:[^"\\]|\\.)*")|\bYYASSET_REF\((0x[\da-fA-F]+)\)|\((-\d+)\)|\s*([=!<>]==?|[-+*/%&|^]=|=>|&&|\|\||=)\s*|,\s*|;(?=\s*[;}])|\}\s*;|\b(if|for|switch|while)\(|\)\{/g;
  const tidied = new WeakMap();
  function tidy(fn, text) {
    if (!tidied.has(fn)) {
      tidied.set(fn, text.replace(PARTS, (all, string, asset, minus, sign, word) => (string || (asset ? String(Number(asset) & 0xffffff) : minus
        || (sign ? ` ${sign} ` : word ? `${word} (` : all[0] === ',' ? ', ' : all[0] === '}' ? '} ' : all === '){' ? ') {' : ';')))));
    }
    return tidied.get(fn);
  }
  // The newest builds take the ball away for a moment between plays. This one is in no state and held by nobody.
  const NO_BALL = Object.freeze({});
  // Ball flight as the game does it: drag 0.986, gravity 0.08, lift 0.35 of speed. 20 px = 1 yard.
  // push: how far the wind moves it each tick, by its height.
  function carry(v, push) {
    let x = 0, z = 8, vz = v * 0.35;
    for (let i = 0; i < 400 && z > 1; i++) { v *= 0.986; vz -= 0.08; z += vz; x += v + (push ? push(z) : 0); }
    return x;
  }
  // How much to multiply throw power so a full drag goes 1.15x (arm 1) to 1.5x (arm 10) as far.
  function powerBoost(power) {
    const arm = clamp((power - 0.08) / 0.004, 1, 10), v = power * 100;
    const target = carry(v) * (1.15 + 0.35 * (arm - 1) / 9);
    let lo = v, hi = v * 2;
    for (let i = 0; i < 25; i++) { const mid = (lo + hi) / 2; if (carry(mid) < target) lo = mid; else hi = mid; }
    return lo / v;
  }

  function discover() {
    let N = null;
    const keys = Object.keys(window);
    for (const k of keys) {
      const v = read(window, k);
      if (v && typeof v === 'object' && read(v, 'window') !== v && typeof read(v, 'x_scrim') === 'string') { N = v; break; }
    }
    if (!N && READABLE()) N = readableNames();
    if (!N) return 'name table';
    const missing = NAMES.find((n) => typeof N[n] !== 'string');
    if (missing) return missing;

    // The offense's movement decisions: the only function using the route's end direction and force 0.9.
    let aimKey = null, rushKey = null, lookupKey = null, controllerId = null;
    const lookup = new RegExp(`(\\w+)\\(\\s*\\w+,\\s*\\w+,\\s*(\\d+)\\s*\\)\\.${N.x_scrim}\\b`);
    for (const k of keys) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      if (!aimKey && fn.length === 2 && s.includes(`.${N.my_route_end_dir}`) && s.includes(`.${N.jforce} = 0.9`)) aimKey = k;
      if (!rushKey && fn.length === 2 && ['defensive_cover', 'randyards', 'bouncedist', 'jforce'].every((n) => s.includes(`.${N[n]}`))) rushKey = k;
      if (!lookupKey) { const m = lookup.exec(s); if (m) { lookupKey = m[1]; controllerId = Number(m[2]); } }
      if (aimKey && rushKey && lookupKey) return { N, aimKey, rushKey, lookupKey, controllerId };
    }
    return !aimKey ? 'blocking function' : !rushKey ? 'rush function' : 'instance lookup';
  }

  // The functions that read a point of a player's route (the game follows: start + point).
  function findRouteReaders(N) {
    const reader = (start) => new RegExp(`\\.${start}\\b[\\s)]*,\\s*(?:\\w+\\(\\s*)?(\\w+)\\(\\s*\\w+\\.${N.my_route},\\s*\\w+\\.${N.my_route_point}\\b`);
    const rx = reader(N.my_route_startx), ry = reader(N.my_route_starty);
    let x = null, y = null;
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      if (!x) { const m = rx.exec(s); if (m) x = m[1]; }
      if (!y) { const m = ry.exec(s); if (m) y = m[1]; }
      if (x && y) return { x, y };
    }
    console.warn('[brb] route reader not found, run blocking aims beside the running back');
    return null;
  }

  // Once the ball is carried the game moves everyone with a different function, so blocking
  // has to hook that one too.
  function findCarryMove(N, aimKey) {
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function' || fn.length !== 2 || k === aimKey) continue;
      const s = source(fn);
      if (new RegExp(`\\.${N.jforce} = 0\\.1\\b`).test(s) && s.includes(`.${N.my_route}`) && s.includes(`.${N.position}`)
          && s.includes('0.001')) return k;
    }
    return null;
  }

  // The star of a LEGEND team: a snarling face in blood red. One letter per pixel, colours as blue, green, red.
  // O is the outline: blue for the offense, red for the defense.
  const STAR_PAINT = { O: 'edge', K: 0x04020a, D: 0x0a0634, M: 0x0c0a56, R: 0x100c78, B: 0x1a1498, H: 0x3a34d8, Y: 0x1a8cff, E: 0x60f0ff, W: 0xe8f0f4 };
  const STAR_EDGE = { offense: 0xffe05a, defense: 0x3a34ff };
  const LEGEND_STAR = [
    '.........O.........',
    '........OHO........',
    '.......OHBRO.......',
    '.......OBRMO.......',
    'OOOOOOOHBRMMOOOOOOO',
    'OHBBBBBBRRRMMMMMMDO',
    '.OKKBBBBRRRMMMMKKO.',
    '..OKKKBBRRRMMKKKO..',
    '..OBYEKKRRMKKEYDO..',
    '...OBYEEKRKEEYDO...',
    '...OBKYYKRKYYKDO...',
    '...OBRKKRRRKKMDO...',
    '...OKWKWKWKWKWKO...',
    '..OBKWKKKKKKKWKDO..',
    '..OBKKKWKWKWKKKDO..',
    '.OBRRKKOOOOOKKMMDO.',
    '.OBROOO.....OOOMDO.',
    '.OOO...........OOO.',
  ];
  // The same rows as runs of one colour, for half stars too: [x, y, length, colour].
  const starRuns = (width) => LEGEND_STAR.flatMap((row, y) => {
    const out = [];
    for (let x = 0; x < width; x++) {
      const last = out[out.length - 1], c = STAR_PAINT[row[x]];
      if (c === undefined) continue;
      if (last && last[3] === c && last[0] + last[2] === x) last[2]++; else out.push([x, y, 1, c]);
    }
    return out;
  });
  const FULL_STAR = starRuns(19), HALF_A_STAR = starRuns(10);
  function install({ N, aimKey, rushKey, lookupKey, controllerId }) {
    const aimSource = source(window[aimKey]);
    const carryKey = findCarryMove(N, aimKey);
    const readers = findRouteReaders(N);
    const stats = { runBlocks: 0, hole: null };
    window.__brbRun = stats;       // inspect in the console
    const inst = (id) => window[lookupKey](null, null, id);
    const touch = installPullBack();
    const edges = {};            // the outside rusher on each side
    const defenders = new Set(); // everyone on defense while the QB drops back
    // Everyone on defense who is moving right now, for the men who block for a runner. (On a quick handoff the list above
    // starts empty: the QB never drops back.)
    const seen = new Map();
    const spot = (self) => { if (self[N.offense] === false) seen.set(self, performance.now()); };
    function tacklers() {
      const now = performance.now();
      for (const [d, at] of seen) if (now - at > 100) seen.delete(d);
      return seen.keys();
    }
    let badges = { has: () => false, helped() {} }, legend = { active: () => false, cover() {}, receiver() {}, chase() {}, coverKick() {} };   // until installed below
    let weather = { long: () => on('longThrow'), arm: () => 1, drops: () => null, losesPick: () => null, wind: () => null };
    let elapsed = 0, last = 0;   // time since the snap, not counting pauses

    // The pull back is measured from where you first pressed and capped at MAX_DRAG, so pulling past the cap left
    // dead travel before the throw got weaker again. Past the cap, bring the start point along with the pointer.
    function installPullBack() {
      const key = Object.keys(window).find((k) => {
        const fn = read(window, k);
        return typeof fn === 'function' && new RegExp(`\\.${N.dragdist} = min\\(`).test(source(fn));
      });
      const original = key && window[key];
      const [, mx, my] = (key && /var \w+ = (\w+)\(0\);\s*var \w+ = (\w+)\(0\);/.exec(source(original))) || [];   // the pointer
      if (!mx || !my) { console.warn('[brb] pull back not found: throws keep the dead travel past full power'); return null; }
      window[key] = function (ball) {
        try {
          if (ball[N.state] === BALL_WITH_QB) {
            const x = window[mx](0), y = window[my](0);
            const dx = x - ball[N.xtouch], dy = y - ball[N.ytouch], far = Math.hypot(dx, dy);
            if (far > MAX_DRAG) { ball[N.xtouch] = x - dx * MAX_DRAG / far; ball[N.ytouch] = y - dy * MAX_DRAG / far; }
          }
        } catch (e) { /* the game's own way still works */ }
        return original.apply(this, arguments);
      };
      const [, mouse] = new RegExp(`(\\w+)\\.${N.get_mouse_x}\\(\\)`).exec(source(original)) || [];
      if (!mouse || !read(window, mouse)) return null;
      return { key, spot: () => ({ x: window[mouse][N.get_mouse_x](), y: window[mouse][N.get_mouse_y]() }) };   // the pointer on the field
    }

    function newPlay() {
      elapsed = 0;
      hole = null;
      edges[-1] = edges[1] = null;
      across.clear();
      defenders.clear();
    }

    // The QB while he has the ball on a dropback, otherwise null.
    function passer() {
      const ball = (inst(window.global[N.master_ball]) || NO_BALL);
      const qb = ball[N.state] === BALL_WITH_QB && ball[N.holder] > 0 ? inst(ball[N.holder]) : null;
      // On a kick the game gives the kicker the quarterback's position.
      if (!qb || qb[N.position] !== POS_QB || inst(controllerId)[N.kicking]) { if (!runner()) newPlay(); return null; }
      const now = performance.now();
      if (now - last > 1000) newPlay();
      elapsed += Math.min(now - last, 50);
      last = now;
      return qb;
    }

    // A finished route is deleted but its number stays on the player, so ask the game if it still exists.
    const exists = new RegExp(`!\\w+\\(\\s*(\\w+)\\(\\s*\\w+\\.${N.my_route}\\s*\\)\\s*\\)`).exec(aimSource);
    if (!exists) console.warn('[brb] route check not found, receivers keep the normal range');
    const hasRoute = (p) => !exists || !!window[exists[1]](p[N.my_route]);

    // Raise the QB's throw power. Only long drags gain, so short passes feel the same.
    function armUp(qb) {
      const now = performance.now();
      if (qb.__brbThrow && now - qb.__brbThrow.at < 12) return;   // once per tick
      let t = qb.__brbThrow;
      if (!t || qb[N.my_throw_power] !== t.set) t = qb.__brbThrow = { base: qb[N.my_throw_power], x: qb.x, y: qb.y };
      const dx = (qb.x - t.x) * inst(controllerId)[N.drivedir], dy = Math.abs(qb.y - t.y);
      t.x = qb.x;
      t.y = qb.y; t.at = now;
      let power = t.base;
      if (on('longThrow')) {
        const ball = (inst(window.global[N.master_ball]) || NO_BALL);
        const drag = clamp(((ball[N.dragdist] || 0) - 20) / 80, 0, 1);
        // The game's own drop back costs nothing, only moving him with the keys does.
        const steered = now - (window.__brb.steeredAt || -1000) < 100;
        let moving = !steered || dx > 0.3 ? 1 : dx < -0.3 ? BACKWARD : dy > 0.3 ? SIDEWAYS : 1;   // any forward motion: full power
        if (moving < 1 && badges.has(qb, 'run')) { moving = 1; qb.brbPlay.moved = now; }
        power = t.base * (1 + (weather.long() ? powerBoost(t.base) - 1 : 0) * drag * drag) * (1 - (1 - moving) * drag);
      }
      t.set = qb[N.my_throw_power] = power * weather.arm();
    }

    // The running back's path, noted before the handoff, in field coordinates.
    const paths = new WeakMap();     // back -> his path (there can be two backs)
    let hole = null, handoffAt = 0;
    function readPath(rb) {
      if (!readers || !hasRoute(rb)) return null;
      const points = [];
      for (let i = 0; i < 16; i++) {
        let px, py;
        try {                                            // the game throws past a route's last point
          px = window[readers.x](rb[N.my_route], i);
          py = window[readers.y](rb[N.my_route], i);
        } catch (e) { break; }
        const last = points[points.length - 1];
        const y0 = rb[N.my_route_starty];                // the game flips routes that start in the lower half
        const p = { x: rb[N.my_route_startx] + px, y: y0 > 300 ? y0 - py : y0 + py };
        if (i && ((!px && !py) || (last && p.x === last.x && p.y === last.y))) break;
        points.push(p);
      }
      return points.length > 1 ? points : null;
    }
    function notePath(rb) { const points = readPath(rb); if (points) paths.set(rb, points); }

    // The game throws his route away as he takes the ball and he runs straight. That is meant to be, and its own plays keep it.
    // The mod's plays are drawn with a hole on the route, so there he stays on it to the end, or until you press anything. Not on a route that comes back.
    const drawnPlay = () => !!(window.__brb.playbook && window.__brb.playbook.play);
    let trip = null, pressed = 0;    // trip: { noted, points, next, from }
    for (const kind of ['keydown', 'pointerdown', 'touchstart']) window.addEventListener(kind, (e) => {
      if (kind === 'keydown' ? e.code !== 'Escape' : e.target === document.querySelector('canvas')) pressed = performance.now();      // pausing isn't steering
    }, true);
    function followPath(rb) {
      const now = performance.now(), ahead = (p) => -field().depthOf(p) + field().depthOf(rb);      // px upfield of him
      const noted = paths.get(rb);     // noted again before every handoff, and never after it: a new one is a new run
      if (!noted) return;
      if (!trip || trip.noted !== noted) {
        const depth = field().depthOf;
        const points = noted.some((p, i) => i && depth(p) > depth(noted[i - 1]) + 4) ? [] : noted;      // it comes back: not a run, so go straight
        // Pick up the path at the leg he is on.
        let next = points.length, best = Infinity;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i], dx = b.x - a.x, dy = b.y - a.y;
          const t = clamp(((rb.x - a.x) * dx + (rb.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), far = Math.hypot(a.x + dx * t - rb.x, a.y + dy * t - rb.y);
          if (far < best - 0.5) { best = far; next = i; }
        }
        trip = { noted, points, next, from: now };
      }
      if (Math.max(pressed, window.__brb.swipedAt || 0) > trip.from) trip.next = trip.points.length;
      while (trip.next < trip.points.length && Math.hypot(trip.points[trip.next].x - rb.x, trip.points[trip.next].y - rb.y) < 14) trip.next++;
      const to = trip.points[trip.next];
      if (!to || !CAN_MOVE.includes(rb[N.anim])) return;
      if (ahead(to) < -10) { trip.next = trip.points.length; return; }          // he is already past it
      run(rb, { x: to.x, y: clamp(to.y, 140, 460) }, 1);
    }


    // Where the path meets the line of scrimmage, or its furthest point if it stops short.
    function findHole(rb) {
      const f = field();
      let best = null;
      for (const p of paths.get(rb) || []) {
        if (!best || f.depthOf(p) < f.depthOf(best)) best = p;
        if (f.depthOf(p) <= 0) break;
      }
      return { y: clamp(best ? best.y : rb.y, 140, 460) };
    }

    // The ball carrier after a handoff, otherwise null. A scrambling QB or a catch is not a run play.
    let handedOff = false;
    function runner() {
      const ball = (inst(window.global[N.master_ball]) || NO_BALL), state = ball[N.state];
      if (state === BALL_HANDOFF) handedOff = true;
      else if (state !== BALL_CARRIED) handedOff = false;
      if (!handedOff || !(ball[N.holder] > 0)) return null;
      const rb = inst(ball[N.holder]);
      return rb && rb[N.position] === POS_RB && !rb[N.qb_rushing] ? rb : null;
    }

    function openHole(rb) { hole = findHole(rb); handoffAt = performance.now(); stats.hole = Math.round(hole.y); }

    // The blocking path drawn on the field, noted before anything takes it off the player. He stays on it to the end.
    const lanes = new WeakMap();     // blocker -> { route, x, y, points, next }
    function laneOf(self) {
      const had = lanes.get(self), x = self[N.my_route_startx], y = self[N.my_route_starty];
      if (!self[N.te_blocking]) return null;
      if (!hasRoute(self) || (had && had.route === self[N.my_route] && had.x === x && had.y === y && Math.hypot(self.x - x, self.y - y) > 4)) return had || null;
      const points = readPath(self);
      if (points) lanes.set(self, { route: self[N.my_route], x, y, points, next: 1 });
      return lanes.get(self) || null;
    }
    // Where his path goes next, or null at the end of it.
    function nextOn(self, lane) {
      while (lane.next < lane.points.length && Math.hypot(lane.points[lane.next].x - self.x, lane.points[lane.next].y - self.y) < 14) lane.next++;
      return lane.points[lane.next] || null;
    }
    // The handoff takes most of a second, and the quarterback still holds the ball then.
    const handing = () => (inst(window.global[N.master_ball]) || NO_BALL)[N.state] === BALL_HANDOFF;

    // Before the back has the ball: run the path that is drawn, then wait there, and only take on a man who comes close.
    function leadOut(self, lane) {
      self[N.my_route] = NO_ROUTE;
      brace(self, true);
      if (!CAN_MOVE.includes(self[N.anim])) return;
      const to = nextOn(self, lane);
      if (to) { run(self, to, 1); return; }
      let man = null, best = LEAD_GUARD;
      for (const d of tacklers()) {
        const gap = Math.hypot(d.x - self.x, d.y - self.y);
        if (gap < best && !(d[N.tackling] > 0) && CAN_MOVE.includes(d[N.anim])) { man = d; best = gap; }
      }
      if (man) run(self, man, 1); else self[N.jforce] = 0;
    }

    // A lead blocker runs ahead of the ball carrier at whoever can stop him. His first hit puts the man on the
    // ground, once a play. After that he locks up with the next one and drives him away from the runner.
    function leadBlock(self, rb, lane) {
      const f = field(), dir = inst(controllerId)[N.drivedir], lead = self.brbLead;
      if (!hole) openHole(rb);
      brace(self, true);
      self[N.my_route] = NO_ROUTE;
      const flatten = (d) => {
        lead.hit = true;
        d[N.tackling] = self[N.tackling] = NO_ROUTE;                            // nobody
        window[setAnim](d, self, ANIM_DOWN);
        if (self[N.anim] === ANIM_ENGAGED) window[setAnim](self, self, 2);
        if (window.__brb.runOver) window.__brb.runOver(self, d);
        stats.leadHits = (stats.leadHits || 0) + 1;
      };
      if (self[N.anim] === ANIM_ENGAGED && self[N.tackling] > 0) {
        const d = inst(self[N.tackling]), side = d.y >= rb.y ? 1 : -1;
        if (!lead.hit && setAnim) { flatten(d); return; }
        slide(d, { x: d.x + dir * 14, y: clamp(d.y + side * 14, 125, 475) }, LEAD_PUSH);
        slide(self, { x: d.x - dir * 6, y: d.y - side * 6 }, LEAD_PUSH * 1.5);
        return;
      }
      if (!CAN_MOVE.includes(self[N.anim])) return;
      const to = lane && f.depthOf(rb) > f.depthOf(self) - 10 ? nextOn(self, lane) : null;      // done with his path once the runner is past him
      let man = null, best = 260;
      for (const d of tacklers()) {
        if (d[N.tackling] > 0 || !CAN_MOVE.includes(d[N.anim]) || f.depthOf(d) > f.depthOf(rb) + 5) continue;    // the runner is already past him
        const run = Math.hypot(d.x - self.x, d.y - self.y), threat = Math.hypot(d.x - rb.x, d.y - rb.y);
        if (threat > 130 && run > 45) continue;                                 // no danger yet: stay with the runner
        if (run > LEAD_REACH + 14 && (to || (Number(d[N.position]) === POS_LINE_RUSHER && threat > 55))) continue;      // stay on the path, and leave the linemen to the line
        const cost = run * 0.5 + threat;
        if (cost < best) { man = d; best = cost; }
      }
      if (!man && to) { run(self, to, LEAD_SPEED); return; }
      if (!man) { run(self, { x: rb.x + dir * 50, y: rb.y + clamp(f.depthOf(rb) > 0 ? hole.y - rb.y : 0, -30, 30) }, 1); return; }
      const gap = Math.hypot(man.x - self.x, man.y - self.y);
      if (gap < LEAD_REACH && !lead.hit && setAnim) { flatten(man); return; }
      const ahead = Math.min(gap / 5, 12);
      const early = f.depthOf(rb) - f.depthOf(self) > LEASH && gap > 50;       // too far in front: let the runner catch up
      run(self, { x: man.x + man[N.hspeed] * ahead, y: man.y + man[N.vspeed] * ahead }, early ? 0.5 : LEAD_SPEED);
    }

    // Receivers and tight ends block for a run, and so does a man whose job this play is to block. Left to the game, a
    // receiver lets go of any block until his route is over, goes for the closest defender even if he is already blocked,
    // and stands still after his first one.
    const claims = new Map();        // defender -> { by, at }: who is on his way to him, so two don't take the same man
    const held = new WeakMap();      // blocker -> { man, since }: the block he is in
    // The ball carrier they block for: the back, a quarterback who runs or is handing it off (the handoff takes most of a second), or for a blocking man, whoever has it.
    function carrier(self) {
      const back = runner();
      if (back) return back;
      const ball = (inst(window.global[N.master_ball]) || NO_BALL), p = [BALL_CARRIED, BALL_HANDOFF].includes(ball[N.state]) && ball[N.holder] > 0 ? inst(ball[N.holder]) : null;
      return p && p !== self && p[N.offense] === self[N.offense] && (p[N.position] === POS_QB || self[N.position] === POS_BLOCKER) ? p : null;
    }
    const isEnd = (self) => self[N.inum] === 8 || self[N.inum] === 10;
    const canStalk = (self) => STALKERS.includes(self[N.inum]) && !self.brbLead && !sevenOnSeven() && [POS_TE, POS_WR, POS_BLOCKER].includes(self[N.position]);
    // The man across from someone split out wide, by where the two line up: a corner, safety or linebacker, never a lineman.
    // Picked once a play. When two receivers are near the same one, he goes to the closer.
    const across = new Map();        // blocker -> his man this play
    const split = new Map();         // everyone split out -> when he last moved
    function manAcross(self) {
      const now = performance.now(), had = across.get(self);
      if (had) return had;
      const cost = (p, d) => Math.abs(p[N.my_route_starty] - d.y) + Math.abs(p.x - d.x) * 0.3;
      const taken = [...across.values()], waiting = [...split].filter(([p, at]) => now - at < 100 && !across.has(p)).map(([p]) => p);
      let man = null, best = STALK_RANGE;
      for (const d of tacklers()) {
        const far = cost(self, d);
        if (far >= best || Number(d[N.position]) === POS_LINE_RUSHER || taken.includes(d) || waiting.some((p) => p !== self && cost(p, d) < far)) continue;
        man = d;
        best = far;
      }
      if (man) across.set(self, man);
      return man;
    }
    function stalk(self, ballman, reachOut = STALK_RANGE) {
      const f = field(), now = performance.now(), past = (d) => f.depthOf(d) > f.depthOf(ballman) + 5;
      self[N.my_route] = NO_ROUTE;
      if (self[N.anim] === ANIM_ENGAGED && self[N.tackling] > 0) {
        const d = inst(self[N.tackling]);
        let block = held.get(self);
        if (!block || block.man !== d) held.set(self, block = { man: d, since: now });
        const { hold, push } = STALK[isEnd(self) ? 'end' : 'receiver'];
        brace(self, now - block.since < hold);
        const side = d.y >= ballman.y ? 1 : -1;
        slide(d, { x: d.x, y: clamp(d.y + side * 12, 125, 475) }, push);         // away from the runner
        slide(self, { x: d.x - Math.sign(d.x - ballman.x) * 4, y: d.y - side * 7 }, push * 1.5);
        return true;
      }
      brace(self, false);
      if (!CAN_MOVE.includes(self[N.anim])) return true;
      const wide = isWide(self), mine = wide ? manAcross(self) : null;
      // Told to block next to the line: the man ahead of him, not one further inside. His path is drawn straight.
      const lane = wide ? null : laneOf(self);
      const inLane = (d) => !lane || Math.abs(d.y - lane.y) < (Number(d[N.position]) === POS_LINE_RUSHER ? LANE_LINE : LANE);
      const open = (d) => !(d[N.tackling] > 0) && CAN_MOVE.includes(d[N.anim]) && !past(d) && inLane(d);
      const to = lane && nextOn(self, lane), near = (d) => !to || Math.hypot(d.x - self.x, d.y - self.y) < LEAD_REACH;      // up his path first
      let man = mine && open(mine) ? mine : null, best = Infinity;
      if (!man) for (const d of tacklers()) {
        if (wide ? Number(d[N.position]) === POS_LINE_RUSHER : [...across.values()].includes(d)) continue;      // the line is not a receiver's job
        const claim = claims.get(d);
        if (!open(d) || !near(d) || (claim && claim.by !== self && now - claim.at < 120)) continue;
        const far = Math.hypot(d.x - self.x, d.y - self.y);
        if (far > (wide ? NEXT_MAN : reachOut)) continue;
        const cost = far + Math.hypot(d.x - ballman.x, d.y - ballman.y) * 0.4 - (claim && claim.by === self ? 25 : 0);      // he keeps the man he picked
        if (cost < best) { man = d; best = cost; }
      }
      if (!man && to) { run(self, to, 1); return true; }
      if (!man) return false;
      claims.set(man, { by: self, at: now });
      // Get between him and the runner, where the two of them can meet.
      const pace = Math.max(1, Math.hypot(self[N.hspeed], self[N.vspeed]), Math.hypot(man[N.hspeed], man[N.vspeed]) * 0.95);
      let ahead = 0;
      for (let i = 0; i < 4; i++) ahead = Math.min(45, Math.hypot(man.x + man[N.hspeed] * ahead - self.x, man.y + man[N.vspeed] * ahead - self.y) / pace);
      const mx = man.x + man[N.hspeed] * ahead, my = man.y + man[N.vspeed] * ahead, dx = ballman.x - mx, dy = ballman.y - my, d = Math.hypot(dx, dy) || 1;
      const lead = Math.min(8, d / 2) / d;
      run(self, { x: mx + dx * lead, y: my + dy * lead }, 1);
      return true;
    }

    // Open a hole on the running path: drive each man forward and off to his side of it.
    function runBlock(self, rb) {
      const f = field(), dir = inst(controllerId)[N.drivedir];
      if (!hole) openHole(rb);
      stats.runBlocks++;
      brace(self, performance.now() - handoffAt < RUN_HOLD);
      self[N.my_route] = NO_ROUTE;
      if (self[N.anim] === ANIM_ENGAGED && self[N.tackling] > 0) {
        const d = inst(self[N.tackling]), side = d.y >= hole.y ? 1 : -1;
        const inHole = Math.abs(d.y - hole.y) < HOLE;
        const to = { x: d.x + dir * (inHole ? 8 : 20), y: clamp(hole.y + side * (HOLE + 12), 125, 475) };
        slide(d, to, RUN_PUSH);
        slide(self, { x: d.x - dir * 6, y: d.y - side * 8 }, RUN_PUSH * 1.5);   // stay between him and the hole
        return;
      }
      if (!CAN_MOVE.includes(self[N.anim])) return;
      // Take the free defender who is most in the way: near the hole and near this blocker.
      let man = null, best = 160;
      for (const d of defenders) {
        if (d[N.tackling] > 0 || !CAN_MOVE.includes(d[N.anim]) || f.depthOf(d) > f.depthOf(self) + 10) continue;
        const cost = Math.hypot(d.x - self.x, d.y - self.y) + Math.abs(d.y - hole.y);
        if (cost < best) { man = d; best = cost; }
      }
      if (man) {
        const side = man.y >= hole.y ? 1 : -1;
        run(self, { x: man.x, y: man.y - side * 8 }, 1);                        // hit him from the hole side
      } else run(self, { x: self.x + dir * 40, y: self.y }, 1);
    }

    // Field position from the offense's view: depth behind the line, width from the center.
    function field() {
      const game = inst(controllerId), dir = game[N.drivedir], x0 = game[N.x_scrim], y0 = game[N.y_scrim];
      return {
        depthOf: (p) => (x0 - p.x) * dir,
        point: (depth, width) => ({ x: x0 - dir * depth, y: clamp(y0 + width, 125, 475) }),
      };
    }

    function run(self, target, force) {
      self[N.jdir] = Math.atan2(self.y - target.y, target.x - self.x) * 180 / Math.PI;
      self[N.jforce] = force;
    }
    function slide(p, target, speed) {
      const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy);
      if (d < 0.01) return;
      const step = Math.min(speed, d) / d;
      p.x += dx * step;
      p.y += dy * step;
    }

    // Hits add up in tacklecount until the player is knocked down. Far below zero, he stays up.
    function brace(p, on) {
      if (on) p[N.tacklecount] = -100000;
      else if (p[N.tacklecount] < 0) p[N.tacklecount] = 0;
    }

    // Outside rushers run a wide arc and turn the corner at the QB's depth.
    const sevenOnSeven = () => { const p = window.__brb && window.__brb.practice; return p && p.active && p.defense === SEVEN; };
    function rush(self) {
      const side = self[N.position] === POS_LINE_RUSHER && EDGE_SIDE[self[N.inum]];
      const qb = passer();
      if (qb) armUp(qb);
      if (qb || runner()) defenders.add(self);
      if (qb && sevenOnSeven()) {                  // only a blitzer may cross the line until the ball is gone
        const f = field();
        if (window.__brb.practice.blitzers.has(self)) {
          if (!CAN_MOVE.includes(self[N.anim])) return;
          const past = beaten.get(self);           // the center he got away from: run around him first
          if (past && f.depthOf(self) < f.depthOf(past) + 6) {
            const side = self.y >= past.y ? 1 : -1;
            run(self, { x: past.x + (qb.x - past.x) * 0.15, y: past.y + side * 24 }, FREE_SPEED);
          } else run(self, qb, past ? FREE_SPEED : BLITZ_SPEED);
        } else if (f.depthOf(self) > 0) { self.x = f.point(0, 0).x; self[N.hspeed] = 0; }
        return;
      }
      if (!qb || !on('pocket')) { if (side) brace(self, false); return; }
      if (!side) return;
      edges[side] = self;
      if (!CAN_MOVE.includes(self[N.anim])) return;
      const f = field(), depth = f.depthOf(self);
      if (depth < f.depthOf(qb) - CORNER) run(self, f.point(depth + 22, side * EDGE_RUSH_WIDTH), 1);
    }

    // Near a sideline the game steers a receiver at a point on the goal line, so once he is past it he
    // turns and runs back toward the QB. During a pass, move that point to the back of the end zone.
    const moved = new Map();     // player -> his real goal line
    function aimPastGoal(self) {
      const ball = (inst(window.global[N.master_ball]) || NO_BALL), state = ball[N.state];
      if (!on('longThrow') || (state !== BALL_WITH_QB && state !== BALL_IN_AIR)) {
        for (const [player, goal] of moved) player[N.goalline_attack] = goal;
        moved.clear();
        return;
      }
      if (moved.has(self) || self[N.position] === POS_QB) return;
      const goal = self[N.goalline_attack];
      moved.set(self, goal);
      self[N.goalline_attack] = goal > 1300 ? goal + END_ZONE : goal - END_ZONE;
    }

    // When a route runs out, the game turns a receiver back to the QB once he is past the range of a normal
    // throw. Let him use the longer range: after a deep route he keeps his heading until he is as far as
    // the QB can throw, or deep in the end zone. After a short one he waits where he is.
    const heading = new WeakMap();   // receiver -> the direction he runs once his route is done
    const drawn = new WeakMap();     // receiver -> how his route was drawn: the way its arrow points, or DOT if he stops there
    const DOT = 999;
    const landing = new RegExp(`(\\d+)\\s*\\)\\.${N.bounce_x}\\b`).exec(aimSource);   // the object marking where a pass lands
    if (!landing) console.warn('[brb] landing spot not found, receivers may stop early');
    // How far his best throw to this man goes, with the options, badges and weather there are right now.
    function longest(qb, man) {
      const { base } = qb.__brbThrow;
      return carry(base * (weather.long() ? powerBoost(base) : 1) * weather.arm() * 100, weather.wind(man.x - qb.x, man.y - qb.y));
    }
    // Out of range he waits, or comes back toward the QB when it is by more than TOO_FAR (px).
    const TOO_FAR = 20, comingBack = new WeakSet();
    function waitInRange(self, qb, range) {
      if (range < -TOO_FAR) comingBack.add(self);
      else if (range > -4) comingBack.delete(self);
      const back = qb && comingBack.has(self);
      if (back) self[N.jdir] = (Math.atan2(self.y - qb.y, qb.x - self.x) * 180 / Math.PI + 360) % 360;
      self[N.jforce] = back ? 1 : 0;
    }
    function runDeep(self) {
      if (self[N.position] !== 3 && self[N.position] !== 4) return;
      if (!CAN_MOVE.includes(self[N.anim])) return;
      if (hasRoute(self)) {
        if (!drawn.has(self) || self[N.my_route_point] <= 1) drawn.set(self, self[N.my_route_end_dir]);   // the game changes it near a sideline
        const arrow = drawn.get(self);
        heading.set(self, arrow === DOT ? self[N.jdir] : arrow);
        return;
      }
      const ball = (inst(window.global[N.master_ball]) || NO_BALL), inAir = ball[N.state] === BALL_IN_AIR, qb = passer();
      const dir = inst(controllerId)[N.drivedir];
      const reach = qb && qb.__brbThrow ? longest(qb, self) : 0;       // the QB's longest throw to him
      if (drawn.get(self) === DOT && qb && !inAir) {             // a hitch, curl or comeback: he stays where it ends
        self[N.my_route_end_dir] = DOT;
        if (self[N.jforce] === 1 || on('longThrow')) self[N.jforce] = 0;
        return;
      }
      if (!on('longThrow')) {        // the game's own way, but nobody runs on past what this QB can throw
        if (qb && reach && Math.hypot(self.x - qb.x, self.y - qb.y) >= reach && (self.x - qb.x) * dir > 0) waitInRange(self, qb, reach - Math.hypot(self.x - qb.x, self.y - qb.y));
        return;
      }
      if (inAir ? !landing || self[N.bouncedist] < 100 : !qb) return;      // close to the ball the game takes him to it
      const deep = heading.has(self) && drawn.get(self) !== DOT && (DEEP_ROUTES.includes(self[N.my_route_name])
        || Math.cos(heading.get(self) * Math.PI / 180) * dir > 0.95);   // or he was running straight upfield
      const range = inAir ? (inst(Number(landing[1]))[N.bounce_x] - self.x) * dir : reach - Math.hypot(self.x - qb.x, self.y - qb.y);
      const end = self[N.my_route_end_dir];                    // set near a sideline, where he runs on upfield
      if (range <= 0) { if (deep || end !== 999) waitInRange(self, qb, inAir ? 0 : range); return; }
      if (!deep) {
        if (inAir || self[N.jforce] !== 0.1) return;           // 0.1 is the game walking him back
        self[N.jforce] = end === 999 ? 0 : 1;
        if (end !== 999) self[N.jdir] = end;
        return;
      }
      const goal = self[N.goalline_attack];                    // already moved into the end zone
      if ((self.x - goal) * dir >= 0) { self[N.jforce] = 0; return; }
      const upfield = dir > 0 ? 0 : 180, was = heading.get(self);
      const across = -Math.sin(was * Math.PI / 180);           // which way he drifts: 1 = down the screen
      const post = self[N.my_route_name] === 'route_post';
      const bend = self.y + across * 40 < 150 || self.y + across * 40 > 450   // room left before the sideline
        || (post && (self.y - 300) * across >= 0);             // a post straightens out in the middle
      if (bend) heading.set(self, upfield);
      self[N.jdir] = heading.get(self);
      self[N.jforce] = 1;
    }

    // A back or tight end whose route is over sits down where it ended, even with a man on him. When covered, he works to
    // the most open spot near there instead, and sits again once he has room.
    const settled = new WeakMap();   // player -> { x, y: where his route ended, to: where he is going, at: when he picked it }
    function getOpen(self) {
      if (self[N.position] !== POS_RB && self[N.position] !== POS_TE) return;
      const state = (inst(window.global[N.master_ball]) || NO_BALL)[N.state], qb = passer();
      if (hasRoute(self) && state !== 0) { settled.set(self, null); return; }
      if (!settled.has(self) || !qb || state !== BALL_WITH_QB || !CAN_MOVE.includes(self[N.anim]) || self[N.jforce] > 0.5) return;   // still running
      let spot = settled.get(self);
      if (!spot) settled.set(self, spot = { x: self.x, y: self.y, to: null, at: 0 });
      const now = performance.now(), f = field(), men = [...defenders].filter((d) => CAN_MOVE.concat(ANIM_ENGAGED).includes(d[N.anim]));
      const room = (x, y) => Math.min(OPEN, ...men.map((d) => Math.hypot(d.x + d[N.hspeed] * 10 - x, d.y + d[N.vspeed] * 10 - y)));
      if (room(self.x, self.y) >= OPEN) { spot.to = null; return; }
      if (!spot.to || now - spot.at > REPICK || Math.hypot(spot.to.x - self.x, spot.to.y - self.y) < 6) {
        let best = room(self.x, self.y) * 1.5 + 8;                              // only move for something better
        spot.to = null;
        spot.at = now;
        for (let i = 0; i < 12; i++) for (const far of [35, 65]) {
          const x = self.x + Math.cos(i * Math.PI / 6) * far, y = self.y + Math.sin(i * Math.PI / 6) * far;
          if (y < 150 || y > 450 || f.depthOf({ x }) > -10 || Math.abs(x - 1300) > 1080 || Math.hypot(x - spot.x, y - spot.y) > ROAM) continue;   // in bounds, past the line, near his route
          const lost = Math.max(0, f.depthOf({ x }) - f.depthOf(spot));            // px he gives up
          if (lost > 30) continue;
          const worth = room(x, y) + room((x + self.x) / 2, (y + self.y) / 2) * 0.5 - lost * 0.4 - far * 0.1;   // and not through a defender
          if (worth > best) { best = worth; spot.to = { x, y }; }
        }
      }
      if (spot.to) run(self, spot.to, WORK_OPEN);
    }

    // The game kicks off as wide as the sideline, where nobody is allowed to catch it, so the returner stood there and
    // watched it drop. Its aim swings from side to side until the kick: start again from the middle before it gets that wide.
    function keepKicksIn() {
      const aim = N.kicky && Object.keys(window).find((k) => {
        const fn = read(window, k), s = typeof fn === 'function' && fn.length === 2 ? source(fn) : '';
        return s.length < 2500 && s.includes(`.${N.kicky} = yyfplus(`) && s.includes('return ');
      });
      if (!aim) { console.warn('[brb] kickoff aim not found: some kickoffs can not be caught'); return; }
      const original = window[aim];
      window[aim] = function (ball) {
        hooks.safe(() => { if (Number(inst(controllerId)[N.kicking]) === KICKOFF && Math.abs(ball[N.kicky] - 300) > KICK_WIDE) ball[N.kicky] = 300; });
        return original.apply(this, arguments);
      };
    }

    // 7 on 7: the blitzer breaks the block. Both men run again, and can't lock up again for a while.
    const beaten = new WeakMap();    // blitzer -> the center he got away from
    let grip = null;                 // the block going on: { rusher, at, time }
    const setAnim = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 3 && new RegExp(`^function[^{]*[\\s{]*\\w+\\.${N.anim} = \\w+;`).test(source(fn));
    });
    if (!setAnim || !N.tackle_time) console.warn('[brb] blocks can not be broken: the game decides how long the center holds a blitzer');
    // The game drops a block as soon as either man has a route, drifts away, or is flattened, so run this one here.
    function lock(self, rusher, spot) {
      const now = performance.now();
      if (!grip || grip.rusher !== rusher) grip = { rusher, until: now + BLOCK_MIN + Math.random() * (BLOCK_MAX - BLOCK_MIN) };
      const over = now > grip.until;
      for (const [p, other] of [[self, rusher], [rusher, self]]) {
        brace(p, !over || p === rusher);           // he stays on his feet when he breaks free
        p[N.my_route] = NO_ROUTE;
        p[N.hspeed] = p[N.vspeed] = 0;
        if (over) {
          p[N.collsize] = 0;                       // or the game locks them up again at once
          window[setAnim](p, p, 2);
        } else if (p[N.anim] !== ANIM_ENGAGED || p[N.tackling] !== other.id) {
          p[N.tackling] = other.id;
          p[N.tackle_time] = now;
          window[setAnim](p, other, ANIM_ENGAGED);
        }
      }
      if (over) { beaten.set(rusher, self); grip = null; return; }
      slide(self, spot, RIDE_SPEED);
      if (Math.hypot(rusher.x - self.x, rusher.y - self.y) > 8) slide(rusher, self, RIDE_SPEED * 3);
      else slide(rusher, spot, RIDE_SPEED / 2);
    }


    // The speed of the fastest defender of these positions.
    const fastestOf = (...positions) => Math.max(0, ...[...defenders].filter((d) => positions.includes(Number(d[N.position]))).map((d) => d[N.my_accel]));

    // The game only keeps a defender from wrestling a receiver while his route lasts. After that, whoever touches him locks up
    // with him and knocks him down. On a pass, nobody holds a receiver past 5 yards, and before that it is only a bump.
    const untouchable = new WeakMap();     // player -> how close the game locks him up with someone, while that is switched off
    function handsOff(self) {
      const state = (inst(window.global[N.master_ball]) || NO_BALL)[N.state], job = Number(self[N.position]), mine = self[N.offense] !== false;
      const depth = -field().depthOf(self), passing = (state === BALL_WITH_QB || state === BALL_IN_AIR) && !inst(controllerId)[N.kicking];
      const target = mine && [POS_RB, POS_TE, POS_WR].includes(job) && !self[N.te_blocking];
      // Defenders from a yard earlier, so a pair on either side of the 5 yards can't lock up. Blockers still get to them.
      const free = passing && (target ? depth > NO_CONTACT : !mine && job >= 7 && job <= 9 && depth > NO_CONTACT - 20);
      if (free && !untouchable.has(self)) untouchable.set(self, self[N.collsize]);
      if (free) self[N.collsize] = 0;
      else if (untouchable.has(self)) { self[N.collsize] = untouchable.get(self); untouchable.delete(self); }
      if (!passing || !target || depth < 0 || self[N.anim] !== ANIM_ENGAGED || !setAnim) return;
      if (depth <= NO_CONTACT && performance.now() < Number(self[N.tackle_time]) + BUMP) return;
      const other = self[N.tackling] > 0 ? inst(self[N.tackling]) : null;
      for (const p of [self, other]) if (p && p[N.anim] === ANIM_ENGAGED) window[setAnim](p, p, 2);
      self[N.tacklecount] = 0;
    }

    const isWide = (self) => Math.abs(self[N.my_route_starty] - inst(controllerId)[N.y_scrim]) > 85;
    function block(self) {
      const thrower = passer();
      if (thrower) armUp(thrower);                 // here too: with no defense there are no rushers to do it
      hooks.safe(() => handsOff(self));
      aimPastGoal(self);
      hooks.safe(() => legend.receiver(self));
      runDeep(self);
      hooks.safe(() => getOpen(self));
      if (self.brbBadges) badges.tick(self, field().depthOf(self), runner(), field().depthOf, fastestOf, legend.active());
      if (self[N.position] === POS_RB && !runner()) notePath(self);
      const lane = laneOf(self);
      const inLine = self[N.position] === POS_BLOCKER && SLOTS[self[N.inum]] && !isWide(self);
      if (on('runBlock') && canStalk(self) && (!inLine || runner() || handing())) {
        if (isWide(self)) split.set(self, performance.now());
        const ballman = carrier(self);
        if (ballman) {
          if (!stalk(self, ballman)) run(self, { x: self.x + inst(controllerId)[N.drivedir] * 40, y: self.y }, 0.7);
          return;
        }
        // Split out and told to block: get on his man from the snap.
        const qb = self[N.position] === POS_BLOCKER && passer();
        if (qb) { if (!stalk(self, qb, STALK_EARLY)) self[N.jforce] = 0; return; }
      }
      if (self[N.position] !== POS_BLOCKER) return;
      const lead = !sevenOnSeven() && self.brbLead, slot = SLOTS[self[N.inum]] || (lead && ['tightEnd', 1]), qb = passer();
      if (!slot) return;
      const rb = runner();
      if (lead && rb) { leadBlock(self, rb, lane); return; }
      if (lead && lane && (qb || handing())) { leadOut(self, lane); return; }
      if (rb) { brace(self, false); if (on('runBlock')) runBlock(self, rb); return; }
      const seven = sevenOnSeven();                // here the center blocks alone, with or without the pocket option
      if (!on('pocket') && !seven) { brace(self, false); return; }
      if (slot[0] === 'tightEnd' && isWide(self)) { brace(self, false); return; }
      const time = legend.active() ? LEGEND_HOLD : HOLD_TIME, wall = badges.has(self, 'wall');
      const holding = !!qb && elapsed < time + (wall ? 2500 : 0);
      if (wall && holding && elapsed > time && self[N.anim] === ANIM_ENGAGED) badges.helped(self, 'wall');
      brace(self, holding);
      if (!qb) return;
      const [role] = slot;
      const start = self[N.my_route_starty] - inst(controllerId)[N.y_scrim];
      const side = role === 'tightEnd' ? Math.sign(start) || slot[1] : slot[1];   // tight ends can line up on either side
      const outside = role === 'tackle' || role === 'tightEnd';
      const f = field(), spot = f.point(POCKET[role].depth, side * POCKET[role].width);
      self[N.my_route] = NO_ROUTE;                 // blocking tight ends have a short route that breaks their block

      if (seven && setAnim && N.tackle_time) {
        const { blitzers } = window.__brb.practice;
        if (grip && !blitzers.has(grip.rusher)) grip = null;   // a new play
        const near = (d) => !beaten.has(d) && CAN_MOVE.concat(ANIM_ENGAGED).includes(d[N.anim]) && Math.hypot(d.x - self.x, d.y - self.y) < CONTACT;
        const rusher = grip ? grip.rusher : [...blitzers].find(near);
        if (rusher) { lock(self, rusher, spot); return; }
      }
      if (self[N.anim] === ANIM_ENGAGED && self[N.tackling] > 0) {
        const rusher = inst(self[N.tackling]);
        if (!outside) {                            // inside: anchor. Give no ground, push back to the spot
          slide(self, spot, RIDE_SPEED);
          slide(rusher, spot, RIDE_SPEED / 2);
          return;
        }
        // Outside: stay on his inside shoulder and ride him upfield, past the QB.
        brace(rusher, holding);
        slide(self, f.point(RIDE.depth, side * RIDE.width), RIDE_SPEED);
        slide(rusher, { x: self.x, y: self.y + side * 9 }, RIDE_SPEED * 2);
        return;
      }
      if (!CAN_MOVE.includes(self[N.anim])) return;

      // A tackle's first job is the edge rusher on his side. Otherwise take the closest man who is up and unblocked,
      // near the line, and for the outside blockers on their own side.
      const free = (d) => d && !(d[N.tackling] > 0) && CAN_MOVE.includes(d[N.anim]);
      const gapTo = (d) => Math.hypot(d.x - self.x, d.y - self.y);
      const center = f.point(0, 0).y;
      let rusher = role === 'tackle' && free(edges[side]) ? edges[side] : null;
      if (!rusher || gapTo(rusher) > OUTSIDE_RANGE) {
        rusher = null;
        for (const d of defenders) {
          if (!free(d) || f.depthOf(d) < -25 || (outside && (d.y - center) * side < 8)) continue;
          if (!rusher || gapTo(d) < gapTo(rusher)) rusher = d;
        }
      }
      if (seven) {                                 // go and meet the closest blitzer, wherever he comes from
        rusher = null;
        for (const d of window.__brb.practice.blitzers) if (free(d) && !beaten.has(d) && (!rusher || gapTo(d) < gapTo(rusher))) rusher = d;
      }
      const gap = rusher ? gapTo(rusher) : Infinity;
      if (seven ? rusher : gap < (outside ? OUTSIDE_RANGE : INSIDE_RANGE)) {
        // Get between him and the QB. Chasing him directly lets him run past.
        const qx = qb.x - rusher.x, qy = qb.y - rusher.y, toQb = Math.hypot(qx, qy) || 1;
        if (seven && f.depthOf(rusher) < 0) {      // still coming: wait where his path crosses the pocket
          const part = clamp((spot.x - rusher.x) / (qx || 1), 0, 1);
          const wait = { x: spot.x, y: rusher.y + qy * part }, far = Math.hypot(wait.x - self.x, wait.y - self.y);
          run(self, wait, far < 2 ? 0 : clamp(far / 10, 0.3, 1));
          return;
        }
        const lead = Math.min(outside || seven ? 14 : 5, gap * 0.6, toQb) / toQb;
        run(self, { x: rusher.x + qx * lead, y: rusher.y + qy * lead }, 1);
        return;
      }
      const distance = Math.hypot(spot.x - self.x, spot.y - self.y);
      run(self, spot, distance < 2 ? 0 : clamp(distance / 15, 0.2, 1));
    }

    // The game moves the ball from the line to the quarterback's hands in one step, as he starts to aim. In practice, where the
    // line may be empty, show it fly back from the center.
    function installSnap() {
      const holdKey = Object.keys(window).find((k) => {        // keeps the ball on whoever carries it
        const fn = read(window, k);
        return typeof fn === 'function' && fn.length === 2 && source(fn).includes(`.${N.height} = 36`);
      });
      if (!holdKey) { console.warn('[brb] snap not found: the ball starts with the quarterback'); return; }
      after(holdKey, (ball) => {
        const practice = window.__brb && window.__brb.practice, state = ball[N.state], game = inst(controllerId);
        if (!practice || !practice.active || game[N.kicking] || state !== BALL_WITH_QB) return;
        if (!practice.snapAt) practice.snapAt = performance.now();
        const t = (performance.now() - practice.snapAt) / SNAP_TIME;
        if (t >= 1) return;
        ball.x = game[N.x_scrim] + (ball.x - game[N.x_scrim]) * t;
        ball.y = game[N.y_scrim] + (ball.y - game[N.y_scrim]) * t;
        ball[N.height] = 2 + (ball[N.height] - 2) * t;
      });
    }

    let warned = false;
    function after(key, change) {
      const original = window[key];
      window[key] = function (self) {
        const result = original.apply(this, arguments);
        try { change(self); } catch (e) { if (!warned) { warned = true; console.warn('[brb] error, normal behavior used', e); } }
        return result;
      };
    }
    after(aimKey, block);
    const team = findTeam(N), hooks = gameHooks(N, inst, controllerId, findGameFunctions(N));      // before anything is wrapped
    // A match fits the game, and what is drawn over it, to the window's shape. The game never undoes that in a browser, so
    // afterwards every menu was stretched and off center until a refresh. The menus fit themselves once they forget the size.
    if (window.__brb && N.canvaswidth && hooks.drawSize) window.__brb.refit = () => hooks.safe(() => {
      hooks.game()[N.canvaswidth] = 0;
      window[hooks.drawSize](480, 270);
    });
    else console.warn('[brb] menu size not found: menus can be off center after a match');
    // The first page after a match lays out its messages before the call above comes, for the match's width: their CONTINUE
    // was too far over, or off the page. So when a page asks how wide it is, fit it first.
    const wide = hooks.goButton && hooks.goButton.width, askWide = wide && window[wide];
    if (askWide && window.__brb && window.__brb.refit) window[wide] = function () {
      const now = askWide.apply(this, arguments), page = now !== 480 && window.__brb.roomName ? window.__brb.roomName() : '';
      if (!page || page === 'rm_match') return now;
      window.__brb.refit();
      return askWide.apply(this, arguments);
    };
    installPractice(N, inst, controllerId);
    installReplay(N, inst, controllerId, hooks, team);
    const roster = installOneOfEach(N);
    installOutOfPosition(N, hooks, team);              // under the playbook and badges, which need his spot on the field
    installPlaybook(N, inst, controllerId, touch, roster);
    installMyPlays(N, inst, controllerId, team);
    badges = installBadges(N, inst, hooks, team);
    legend = installLegend(N, hooks, team);
    weather = installWeather(N, hooks, team, badges);
    installWeatherLooks(N, hooks, badges);
    installCheats(N, hooks, team, badges.six);
    installBonuses(N, hooks, team, legend);
    installClutch(N, hooks, legend);
    installOvertime(N, hooks);
    installSwitchKick(N, hooks, badges);
    installExit(hooks);
    installReceiverRushing(N, hooks, team);
    installButtonRows(N, hooks);
    installRouteColors(N, hooks);
    installQuickLevels(N, hooks, team);
    installSeasonStats(N, hooks, team, legend);
    installBetterAwards(N, hooks, team);
    installSeasonRushing(N, hooks, team);              // around the awards, so both count the same
    installPoses(N, hooks);
    installCatching(N, inst, hooks, legend, badges, weather);
    installSnap();
    after(rushKey, (self) => { spot(self); hooks.safe(() => handsOff(self)); rush(self); hooks.safe(() => legend.cover(self)); });
    keepKicksIn();
    if (carryKey) after(carryKey, (self) => { spot(self); hooks.safe(() => handsOff(self)); aimPastGoal(self); hooks.safe(() => { legend.chase(self); legend.coverKick(self); }); const rb = runner(); if (rb === self && drawnPlay()) followPath(self); if (rb) block(self); else if (on('runBlock') && canStalk(self)) { const p = carrier(self); if (p) stalk(self, p); } });
    else console.warn('[brb] ball-carrier movement function not found: run blocking is off');
    log('installed');
  }


  // The game's own functions behind LEGEND, WEATHER and BADGES, found by what they do before the mod wraps any of them.
  function findGameFunctions(N) {
    const g = {};
    const from = (name, s, pattern) => { if (!g[name]) { const m = pattern.exec(s); if (m) g[name] = m[1]; } };
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      if (s.includes('"catch radius fail"')) g.catching = k;                        // (player, other): can he catch it now
      if (s.includes('"s_tag_backups"')) g.tagBackups = k;                          // (game, other): marks everyone on your team who sits
      from('teCount', s.includes('"strenth"') ? s : '', /yyfequal\((\w+)\(\w+,\s*\w+,\s*3\),\s*1\)/);      // (self, other, position): how many can play there
      if (s.includes('"strenth"')) g.setUpPlayer = k;                               // (player, other): his ratings for this play
      if (s.includes('"s_update_commentary: "')) g.drive = k;                       // (match, other): one step of a drive you don't play
      if (s.includes('"Verify team data..."')) g.save = k;                         // writes the career
      from('set', s, /(\w+)\(\w+, "skill_points", 0\)/);                              // (record, name, value)
      if (fn.length === 3 && s.includes('"s_get_player_potential = "')) g.spotted = k;                // (self, other, coach): his players' potential goes up
      if (fn.length === 3 && s.includes('"flash_time"') && /"strength", 10\)/.test(s)) g.tidyPlayer = k;   // (self, other, record): checks a loaded player
      if (s.includes('"s_do_player_awards"')) {                                     // at the end of a season: MVP and the others
        g.awards = k;
        from('leader', s, new RegExp(`yyfequal\\(\\s*(\\w+)\\(\\s*\\w+,\\s*\\w+,\\s*\\w+\\.${N.myconference}`));      // (self, other, conference, division): the team on top
        from('rookieAge', s, /"age"\),\s*(\w+)\(/);                                  // (self, other)
        const news = /= (\w+)\(\s*\w+\(\s*\w+,\s*\w+,\s*"news_mvp"\s*\),\s*"\$playername",\s*(\w+)\([\s\S]*?"\$position",\s*(\w+)\([\s\S]*?;\s*(\w+)\(/.exec(s);
        if (news) [, g.swap, g.shortName, g.jobName, g.addNews] = news;            // (words, what, with), (self, other, record, short), (self, other, position), (self, other, words)
      }
      const again = !g.sameRoom && s.length < 3000 && /\b(\w+)\(\s*(\w+)\.(\w+)\(\)\s*\);[\s}]*$/.exec(s);        // opens the page you are on again: (page), and what says which page that is
      if (again && source(read(window, again[1])).includes('is not a valid room index')) g.sameRoom = again.slice(1);
      if (s.includes('"msg_QB_aging"')) g.aging = k;                                // a new season: everyone is a year older
      if (fn.length === 3 && s.includes('"max_stamina"') && /return \w+\(round\(/.test(s)) g.potentialStars = k;   // (self, other, record), in half stars
      if (fn.length === 3 && /return 10\b/.test(s)) for (const side of ['offense', 'defense']) {
        if (new RegExp(`\\(\\w+, "${side}", \\w+\\)`).test(s)) g[`${side}Stars`] = k;                // (self, other, team): its rating
      }
      if (fn.length === 3 && s.includes('"news_PlayerInjured"')) g.injured = k;   // (self, other, record): true if a tired player got hurt, rolled after each game
      if (s.includes('"s_destroy_match_objects"')) from('all', s, /= (\w+)\(\s*\d+\s*\)/);               // (kind of object): every one there is
      if (s.includes('"Skill points = "')) from('showLayer', s, /(\w+)\(\w+\.\w+, true\)/);                 // (layer, show)
      if (s.includes('"s_edit_text"')) from('editorId', s, /\(\s*0,\s*0,\s*"PopUps",\s*(\d+)\s*\)/);      // what the EDITOR of a player's name covers the page with
      if (s.includes('"s_update_stats"')) g.gameOver = k;                           // counts the game for your roster
      if (fn.length === 3 && s.includes(`.${N.velocity}`) && s.includes('0.9995')) g.fly = k;       // (ball, other, preview): one tick in the air
      if (s.length < 3000 && [`.${N.stat_view} = 1`, `.${N.stat_view} = 2`, `.${N.player_profile} = `, `.${N.roster}`].every((part) => s.includes(part))) {     // the arrows on the stats page
        if (/yyfplus\([^;]*, 1\)/.test(s)) g.nextPlayer = k; else if (/yyfminus\([^;]*, 1\)/.test(s)) g.lastPlayer = k;
      }
      if (s.includes('"ui_stat_fga"')) {                                            // writes one column of a player's stats
        from('newList', s, new RegExp(`\\.${N.lines} = (\\w+)\\(\\)`));
        from('shownKey', s, /\)\.(\w+) = false;/);                                       // the switch that hides a button
        from('addRow', s, new RegExp(`(\\w+)\\(\\w+\\.${N.lines}, yyfplus`));
      }
      const label = new RegExp(`(\\d+)\\)\\.${N.text} = \\w+\\(\\w+, \\w+, "ui_Difficulty4"\\)`).exec(s);
      if (label) { g.showOptions = k; g.levelText = Number(label[1]); }             // writes the options screen's buttons
      from('words', s, /(\w+)\(\w+,\s*\w+,\s*"ui_Extreme"\)/);                                             // (self, other, key): a line of the game's text
      const tip = />>> Tipped: low2?"\);\s*(\w+)\(\w+, \w+\);\s*(\w+)\(\w+, \w+, false\)/.exec(s);
      if (tip) { g.tipped = k; [, g.bump, g.drop] = tip; }                          // broken up? and what happens when it is
      const weather = /(\w+)\(0,\s*0,\s*"Weather",\s*(\d+)\)/.exec(s);
      if (weather) { g.create = weather[1]; g.weatherId = Number(weather[2]); }     // (x, y, layer, object)
      if (fn.length === 3 && new RegExp(`^function[^{]*[\\s{]*\\w+\\.${N.anim} = \\w+;`).test(s)) g.setAnim = k;   // (player, other, number)
      from('rating', s, new RegExp(`(\\w+)\\(\\w+,\\s*\\w+,\\s*\\w+\\.${N.pmap},\\s*"strenth"\\)`));             // (self, other, record, name)
      from('arc', s, new RegExp(`\\(\\w+,\\s*\\w+,\\s*(\\d+)\\)\\.${N.bounce_x}\\b`));                          // the object that draws a throw's path
      if (s.includes(`.${N.my_route_end_dir} = 999`)) from('setColour', s, /(\w+)\(0\);\s*\w+\(yyftime/);                         // (color): what is drawn next has it
      if (fn.length === 13 && s.length < 1500 && /yyfdivide\(\s*\w+\(\w+\),\s*4\s*\),\s*yyfdivide\(\s*\w+\(\w+\),\s*4\s*\),/.test(s)) g.initials = k;     // (self, other, x, y, words, wide, high, turn, four corner colors, alpha): the initials over your players
      from('drawSize', s, /\(960, 540\);\s*(\w+)\(480, 270\)/);                                         // (wide, high): the size everything is drawn at
      from('gameId', s, new RegExp(`\\(\\w+,\\s*\\w+,\\s*(\\d+)\\)\\.${N.op_difficulty}\\b`));
      from('text', s, new RegExp(`\\.${N.pos_name};[\\s\\S]{0,600}?"attitude"[\\s\\S]{0,200}?(\\w+)\\(\\s*\\w+,\\s*\\w+,\\s*yyfplus\\([^;]*?, 12\\)`));   // (self, other, x, y, words): how the ball carrier's name is written
      const wide = fn.length === 3 && /return yyfdivide\(\s*\w+\((\w+)\(\w+\)\),\s*4\s*\)/.exec(s);
      if (wide) (g.measures = g.measures || []).push(k);                            // (self, other, words): how wide, and how tall
      const button = () => {                                                         // where the game puts a switch button, and which object it is
        const m = /\((\w+)\(\)\),\s*(\d+)\s*\),\s*\w+\((\w+)\((\d+)\)\)\s*\);\s*var \w+ = (\d+);\s*if[^{]*\{[^}]*\}[\s;]*var \w+ = \w+\([^;]*?"Text",\s*(\d+)\)/.exec(s);
        return m && { width: m[1], edge: Number(m[2]), size: m[3], sprite: Number(m[4]), y: Number(m[5]), object: Number(m[6]) };
      };
      if (s.includes('"s_set_up_fieldgoal"')) { g.setUpKick = k; g.goButton = button(); }          // (match, other, kind)
      if (s.includes('"Create audible button: "')) { g.setUpPlay = k; g.kickButton = button(); }   // (match, other, don't ask)
      if (N.timeouts && s.length < 2500 && s.includes(`.${N.timeouts}`)) {                         // clicks on those buttons, for a timeout
        if (new RegExp(`yyfgreater\\(\\w+\\.${N.scrimmage}, 0\\)`).test(s)) g.kickIt = k;
        else if (/\w+\(\w+, \w+, true\)/.test(s)) g.goForIt = k;
      }
      const pat = fn.length === 2 && /^function \w+\(\w+, \w+\)[\s{]*(\w+)\(\w+, \w+, 2\);\s*\w+\(\w+, \w+\);[\s}]*$/.exec(s);
      if (pat) (g.kicks2 = g.kicks2 || []).push([k, pat[1]]);
      const rookie = N.x_rookie && new RegExp(`(\\w+)\\(\\s*\\w+,\\s*(\\d+),\\s*0,\\s*\\w+\\.${N.x_rookie},`).exec(s);
      if (rookie) { g.drawIcon = rookie[1]; g.rookieIcon = Number(rookie[2]); }        // (self, sprite, frame, x, y), and the rookie label
      const loads = s.includes('"roster size="') && new RegExp(`(\\w+) = (\\w+)\\(\\);\\s*\\w+\\(\\s*\\1,[\\s\\S]{0,120}?"roster_"[\\s\\S]{0,900}?(\\w+)\\(\\s*\\w+\\.${N.roster},\\s*\\1\\s*\\)`).exec(s);
      if (loads) [, , g.newRecord, g.addTo] = loads;                                // (), and (list, record): for one more on the team
      from('at', s, new RegExp(`(\\w+)\\(\\w+\\.${N.roster},\\s*\\w+\\)`));                                // (list, index)
    }
    for (const [name, key] of Object.entries(BY_NAME)) if (named(key)) g[name] = key;
    g.extraPoint = ((g.kicks2 || []).find(([, calls]) => calls === g.setUpKick) || [])[0];
    // Is a layer of the page showing? The runtime's own question, next to the function that sets it.
    const flag = g.showLayer && /\.(\w+) = yyGetBool\(\w+\)/.exec(source(window[g.showLayer]));
    if (flag) g.layerShown = Object.keys(window).find((k) => { const fn = read(window, k); return typeof fn === 'function' && fn.length === 1 && new RegExp(`return \\w+\\.${flag[1]}\\b`).test(source(fn)); });
    return g;
  }

  // The game's own names these features use, on top of the ones everything else needs.
  const RULE_NAMES = [
    'pmap', 'op_difficulty', 'my_accel', 'my_tackle_limit', 'stiff_arm', 'strength', 'skill', 'balldist', 'nearest_opp', 'comm_stage', 'comm_gain',
    'possession', 'human_team', 'team_offense', 'team_defense', 'wind', 'wind_dir', 'type', 'velocity', 'direc', 'stamina', 'my_kick_skill', 'my_kick_power',
    'is_dead', 'bounce_y', 'draw_arc', 'potential', 'percent', 'sprite_width', 'sprite_height', 'stafflist', 'roster', 'player_profile', 'year', 'text', 'pos_name', 'my_replay',
  ];

  // What the three features share: hooks that run after the game's own function, and never break it.
  function gameHooks(N, inst, controllerId, g) {
    const lost = ['catching', 'setUpPlayer', 'drive', 'gameOver', 'fly', 'tipped', 'create', 'setAnim', 'rating', 'gameId', 'at'].filter((name) => !g[name]);
    const unnamed = RULE_NAMES.filter((name) => typeof N[name] !== 'string');
    if (unnamed.length) for (const name of Object.keys(g)) delete g[name];                       // hook nothing
    lost.push(...unnamed);
    if (lost.length) console.warn('[brb] game functions not found, some of LEGEND, WEATHER and BADGES is off:', lost.join(', '));
    let warned = false, sky = null, skyAt = -1000;
    const safe = (fn, fallback) => {
      try { return fn(); } catch (e) { if (!warned) { warned = true; console.warn('[brb] game rules error, using the game\'s own', e); } return fallback; }
    };
    return {
      ...g,
      safe,
      inst,
      after(key, change) {
        const original = key && window[key];
        if (!original) return;
        window[key] = function (self) {
          const result = original.apply(this, arguments);
          safe(() => change(self, arguments));
          return result;
        };
      },
      // Everyone on your team, as the game's own records.
      team: () => {
        const game = inst(Number(g.gameId)), out = [];
        if (!game || !(game[N.roster] >= 0)) return out;
        for (let i = 0; i < 40; i++) {
          let map;
          try { map = window[g.at](game[N.roster], i); } catch (e) { break; }
          if (map === undefined || map === null || map < 0) break;
          out.push(map);
        }
        return out;
      },
      match: () => { try { return inst(controllerId); } catch (e) { return null; } },          // null outside a match
      game: () => { try { return inst(Number(g.gameId)); } catch (e) { return null; } },
      // null on a clear day. Asking for something that isn't there is slow, and aiming asks hundreds of times a frame, so
      // the answer is kept for a moment. now: look again, for the code that has just made it.
      weather: (now) => {
        const time = performance.now();
        if (now || time - skyAt > 250) { skyAt = time; try { sky = inst(g.weatherId) || null; } catch (e) { sky = null; } }
        return sky;
      },
      ball: () => { const id = window.global[N.master_ball]; return ((id > 0 || (id && typeof id === 'object')) && inst(id)) || NO_BALL; },     // the newest builds keep a reference here, not a number
      mine: (p) => p[N.offense] !== false && p[N.pmap] >= 0,                                   // one of your own players, on offense
    };
  }
  // A bug in the game: with one healthy tight end it can line him up in both tight end spots. Always on.
  // He keeps the spot that runs a route, and the other spot goes to a player with no name, like any empty spot.
  function installOneOfEach(N) {
    const key = named(BY_NAME.setUpPlayer) || Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 2 && source(fn).includes('"strenth"');
    });                                    // gives each player on the field his name and ratings
    const original = key && window[key];
    const [, pick] = (findStarter() && [0, findStarter()]) || (key && new RegExp(`\\.${N.pmap} = (\\w+)\\(\\w+,\\s*\\w+,\\s*10,\\s*1\\)`).exec(source(original))) || [];   // finds him on the roster
    if (!pick || !N.pos_name) { console.warn('[brb] roster not found: an only tight end can line up twice'); return key; }
    let lined = [];                        // the offense so far this play: { p, position, other }
    window[key] = function (p, other) {
      const position = p[N.position];
      const result = original.apply(this, arguments);
      try {
        if (p[N.offense] === false) return result;
        if (p[N.inum] === 1) lined = [];
        const twin = p[N.pmap] >= 0 && lined.find((l) => l.p !== p && l.p[N.pmap] === p[N.pmap]);
        lined.push({ p, position, other });
        if (twin) nobody(twin.p[N.te_blocking] && !p[N.te_blocking] ? twin : lined[lined.length - 1]);
      } catch (e) { console.warn('[brb] could not check for a player lined up twice', e); }
      return result;
    };
    return key;                            // for the playbook, which changes the same function
    function nobody({ p, position, other }) {
      const now = p[N.position], real = window[pick];
      window[pick] = () => -4;             // the game's "nobody"
      try {
        p[N.pos_name] = p[N.pos_name2] = p[N.pos_name3] = '';
        p[N.position] = position;
        original(p, other);
      } finally { window[pick] = real; p[N.position] = now; }
    }
  }

  // More plays. The game has no playbook: it puts the back, two tight ends and two receivers in fixed places and
  // gives each a random route. This lines the same five up in real formations and draws them designed routes.
  //
  // To add a route, a formation or a play, edit the lists below.
  //
  // A route is a list of points from where the player starts: [yards upfield, distance across].
  // Across is in game pixels: + goes toward the middle of the field, - toward his sideline (7 = about a yard).
  // He keeps running the way the last leg points, unless it comes back toward the QB: then he stops there.
  const ROUTES = {
    // the route tree
    flat: [[1.5, -34], [2.5, -64]],     slant: [[3, 0], [7, 80]],           quickout: [[4, 0], [4, -34]],
    hitch: [[6, 0], [4.5, 18]],         curl: [[11, 0], [8.5, 22]],         comeback: [[13, 0], [10.5, -26]],
    out: [[8, 0], [8, -34]],            dig: [[10, 0], [10, 34]],           go: [[11, 0], [14, 0]],
    post: [[9, 0], [14, 42]],           corner: [[9, 0], [14, -42]],
    drag: [[1.5, 0], [3, 40], [3.5, 120]], cross: [[5, 0], [10, 70], [12, 140]],
    bubble: [[-1.5, -22], [-1, -58]],
    // out of the backfield
    swing: [[0.5, -46], [4, -82]],      wheel: [[1, -52], [4.5, -84], [16, -90]], check: [[8.5, -8], [7.5, -4]],
    // runs: the back follows these before the handoff, and the line opens the hole they point at
    dive: [[7, 0], [9, 0]],             offtackle: [[2.5, -22], [8, -40]],  sweep: [[1.5, -46], [8, -74]],
    stretch: [[2, 40], [8, 95]],        // starts beside the QB and crosses to the other side
    // blockers
    block: [[1.6, 0]],                  lead: [[4, 0], [5.5, 0]],           leadout: [[2, -20], [5.5, -36]],
  };
  const BLOCKS = ['block', 'lead', 'leadout'];
  const DEEP = { go: 'streak', wheel: 'streak', post: 'post', corner: 'corner' };   // so receivers use the longer throwing range

  // Where each man starts: [distance behind the line, distance from the center], + on the strong side, which is
  // picked at random. RB is the running back, TE1 and TE2 the tight ends, WR1 and WR2 the receivers.
  //   under: the QB starts under center and drops back    ball: he can take a handoff too    out: the RB plays receiver
  //   heavy: more likely when a yard or two is needed     wide: more likely when a lot is
  // A play gives the routes in this order: RB, TE1, TE2, WR1, WR2.
  const FORMATIONS = {
    doubles: { RB: [100, -34], TE1: [30, 82], TE2: [30, -82], WR1: [22, -135], WR2: [22, 135], plays: {
      'four verticals': 'check go go go go',
      'smash': 'check corner corner hitch hitch',
      'mesh': 'swing drag drag post go',
      'curl flat': 'check flat flat curl curl',
      'slant flat': 'check flat flat slant slant',
      'outs': 'check out out go go',
      'dig': 'swing dig go dig go' } },
    trips: { wide: true, RB: [100, -34], TE1: [30, 74], TE2: [30, 108], WR1: [22, -132], WR2: [22, 146], plays: {
      'flood': 'check flat out post go',
      'stick': 'swing hitch quickout slant go',
      'levels': 'check drag dig go curl',
      'y cross': 'check cross go dig go',
      'trips slants': 'swing slant slant go slant',
      'bubble screen': 'check hitch bubble go block' } },
    bunch: { RB: [100, -34], TE1: [36, 78], TE2: [16, 94], WR1: [22, -132], WR2: [36, 110], plays: {
      'bunch flood': 'check flat out post go',
      'bunch mesh': 'swing drag corner dig flat',
      'bunch spot': 'check flat corner slant hitch',
      'bunch cross': 'check cross go curl out',
      'bunch sweep': 'stretch block block slant go' } },
    stack: { RB: [100, 34], TE1: [40, 108], TE2: [40, -108], WR1: [18, -112], WR2: [18, 112], plays: {
      'stack verts': 'check out out go go',
      'stack slants': 'check flat flat slant slant',
      'stack smash': 'check corner corner hitch hitch',
      'stack cross': 'swing drag dig go post' } },
    'empty trips': { wide: true, RB: [30, -92], out: true, TE1: [28, 72], TE2: [30, 108], WR1: [22, -140], WR2: [22, 146], plays: {
      'empty stick': 'slant hitch quickout go go',
      'empty flood': 'drag flat out go go',
      'empty verts': 'hitch cross go go go',
      'empty curls': 'flat hitch flat curl curl' } },
    'empty wide back': { wide: true, RB: [22, -146], out: true, TE1: [30, 80], TE2: [14, 60], WR1: [30, -98], WR2: [22, 138], plays: {
      'back go': 'go go drag out curl',
      'back slant': 'slant out drag flat go',
      'back hitch': 'hitch out drag corner go' } },
    ace: { under: true, RB: [135, 0], TE1: [12, 60], TE2: [12, -60], WR1: [22, -138], WR2: [22, 138], plays: {
      'te seams': 'check go go comeback comeback',
      'te outs': 'check out out go go',
      'te cross': 'swing cross drag go post',
      'inside run': 'dive block block slant hitch',
      'play action': 'dive go drag post curl' } },
    'wing twins': { under: true, RB: [135, 0], TE1: [12, 60], TE2: [34, 78], WR1: [22, -138], WR2: [30, -98], plays: {
      'power sweep': 'sweep block block go slant',
      'twins smash': 'check block flat hitch corner',
      'twins slant': 'check go flat slant flat',
      'twins post': 'offtackle block drag post out' } },
    'i formation': { under: true, heavy: true, RB: [140, 0], TE1: [78, 16], TE2: [12, 60], WR1: [22, -135], WR2: [22, 135], plays: {
      'iso': 'dive lead block slant hitch',
      'power': 'offtackle leadout block go curl',
      'fullback flat': 'dive flat drag go comeback',
      'pa cross': 'dive flat cross go dig' } },
    'heavy wing': { under: true, heavy: true, RB: [135, 0], TE1: [12, 46], TE2: [30, 62], WR1: [22, -130], WR2: [26, -58], plays: {
      'jumbo power': 'offtackle block leadout slant block',
      'te flat': 'dive block flat go drag',
      'te seam': 'dive go block curl flat' } },
    'split backs': { RB: [100, -36], TE1: [100, 36], ball: 'TE1', TE2: [12, 60], WR1: [22, -135], WR2: [22, 138], plays: {
      'split lead': 'stretch leadout block slant go',
      'split slants': 'check flat hitch slant slant',
      'split cross': 'swing check cross go dig',
      'split curls': 'check flat go curl curl' } },
    'receiver back': { RB: [100, -36], WR2: [100, 36], ball: 'WR2', TE1: [30, 84], TE2: [12, -60], WR1: [22, -138], plays: {
      'slash wheel': 'check dig hitch go wheel',
      'slash flat': 'check slant hitch curl flat',
      'slash dive': 'dive block block go check' } },
    'fullback gun': { RB: [100, -36], TE1: [68, 40], TE2: [30, -84], WR1: [22, -138], WR2: [22, 138], plays: {
      'gun lead': 'stretch leadout hitch slant go',
      'max protect': 'check block corner hitch go',
      'gun flat': 'check flat go curl curl' } },
  };
  const FIVE = ['RB', 'TE1', 'TE2', 'WR1', 'WR2'], FIVE_NUMBERS = [2, 8, 9, 10, 11];
  const MIX = [true, true, false, false];  // new and old plays, dealt out in a random order: always half and half
  const LEFT = 132, RIGHT = 468;          // keep routes this side of the sidelines
  const EDGE = 135, TACKLES = 60;         // nobody lines up more than this far from the middle of the field

  // How far from the ball a man lines up, on side 1 or -1. The ball is often left or right of the middle of the
  // field, so a line-up too wide for the short side closes up, keeping its spacing. middle is where the ball is.
  function spread(f, width, side, middle) {
    const way = Math.sign(width) * side, room = way > 0 ? 300 + EDGE - middle : middle - 300 + EDGE;
    const widest = Math.max(...['RB', 'TE1', 'TE2', 'WR1', 'WR2'].map((job) => f[job][1] * Math.sign(width)));
    if (Math.abs(width) <= TACKLES || widest <= room) return width * side;
    return way * (TACKLES + (Math.abs(width) - TACKLES) * (room - TACKLES) / (widest - TACKLES));
  }

  function installPlaybook(N, inst, controllerId, touch, roster) {
    const find = (n, ...parts) => Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === n && parts.every((part) => source(fn).includes(part));
    });
    const lineUp = find(2, '"route_fb_flat2"', `.${N.te_blocking}`);         // places one offensive player
    const defend = find(2, `.${N.defensive_cover}`, '2320', `.${N.y_scrim}`, `.${N.inum}`);   // the same for the defense
    const readers = findRouteReaders(N);
    const line = lineUp ? source(window[lineUp]) : '';
    const [, copy] = new RegExp(`\\.${N.my_route} = (\\w+)\\(\\d+\\)`).exec(line) || [];      // makes a new route
    const at = readers ? source(window[readers.x]) : '';
    const [, paths, list] = /= (\w+)\.(\w+)\[/.exec(at) || [], [, points] = /\.(\w+)\[\w+\]\.x\b/.exec(at) || [];
    const lost = ['te_blocking', 'gamepractice', 'y_scrim', 'inum'].find((n) => typeof N[n] !== 'string');
    if (lost || !lineUp || !roster || !copy || !paths || !points) { console.warn('[brb] could not set up the playbook', lost || ''); return; }

    const all = Object.entries(FORMATIONS).flatMap(([formation, f]) => Object.entries(f.plays).map(([name, routes]) => ({ formation, f, name, routes: routes.split(' ') })));
    for (const p of all) if (p.routes.length !== 5 || p.routes.some((r) => !ROUTES[r])) console.warn('[brb] check this play:', p.name);
    const recent = [];
    let play = null, deck = [];
    // next: set to one of the plays above to call it. called: a play of the user's own (see 26-my-plays.js).
    const book = { all, next: null, called: null, get play() { return play; }, formations: FORMATIONS, routes: ROUTES, jobs: FIVE, bend, spread, blocks: BLOCKS };
    if (window.__brb) window.__brb.playbook = book;

    // The turns of a route from y0, kept in bounds: [yards upfield, y].
    function bend(y0, steps, inward) {
      return steps.map(([up, across]) => [up, clamp(y0 + across * inward, Math.min(LEFT, y0), Math.max(RIGHT, y0))]);
    }

    function choose(match) {
      if (book.called) {                   // drawn by the user: the better receiver and tight end get the first spot
        const first = match[N.quarter] === 1 || match[N.quarter] === 4;
        return { ...book.called, jobs: first ? { 2: 'RB', 10: 'TE1', 8: 'TE2', 9: 'WR1', 11: 'WR2' } : { 2: 'RB', 8: 'TE1', 10: 'TE2', 11: 'WR1', 9: 'WR2' } };
      }
      if (!on('plays')) return null;
      if (!book.next) {
        if (!deck.length) deck = [...MIX];
        if (!deck.splice(Math.floor(Math.random() * deck.length), 1)[0]) return null;
      }
      const practice = window.__brb.practice, seven = practice.active && practice.defense === SEVEN;
      const toGo = match[N.yards];
      const options = all.filter((p) => !recent.includes(p) && !(seven && p.routes.some((r) => BLOCKS.includes(r))));
      const weight = ({ f }) => (toGo <= 2 ? (f.heavy ? 4 : f.wide ? 0.5 : 1) : toGo >= 8 ? (f.heavy ? 0.4 : f.wide ? 1.5 : 1) : 1);
      let pick = Math.random() * options.reduce((sum, p) => sum + weight(p), 0);
      const chosen = book.next || options.find((p) => (pick -= weight(p)) < 0) || options[0];
      book.next = null;
      recent.push(chosen);
      if (recent.length > 12) recent.shift();
      // The strong side and which of the two tight ends and receivers does which job change from play to play.
      // A lopsided line-up goes to the open side of the field.
      const lean = FIVE.reduce((sum, job) => sum + chosen.f[job][1], 0), off = 300 - match[N.y_scrim];
      const side = Math.abs(lean) > 60 && Math.abs(off) > 10 ? Math.sign(lean * off) : Math.random() < 0.5 ? 1 : -1, te = Math.random() < 0.5, wr = Math.random() < 0.5;
      return { ...chosen, side, jobs: { 2: 'RB', 8: te ? 'TE1' : 'TE2', 10: te ? 'TE2' : 'TE1', 9: wr ? 'WR1' : 'WR2', 11: wr ? 'WR2' : 'WR1' } };
    }

    function draw(player, steps, inward, dir) {
      const x0 = player[N.my_route_startx] = player.x, y0 = player[N.my_route_starty] = player.y;
      let id = player[N.my_route];
      if (!(id >= 0) || !window[paths][list][id]) id = player[N.my_route] = window[copy](0);
      const route = window[paths][list][id][points], model = route[0];
      const room = dir > 0 ? 2450 - x0 : x0 - 150;                    // to the back of the end zone
      const squeeze = Math.min(1, room / (20 * Math.max(...steps.map(([up]) => up), 1)));
      route.length = 0;
      for (const [up, to] of [[0, y0], ...bend(y0, steps, inward)]) {
        const y = to - y0;
        // The game flips routes that start in the lower half of the field.
        route.push(Object.assign(Object.create(Object.getPrototypeOf(model)), model, { x: up * 20 * squeeze * dir, y: y0 > 300 ? -y : y }));
      }
    }

    function place(player, match) {
      const number = player[N.inum], dir = match[N.drivedir], { f, side, jobs, routes } = play;
      const put = (depth, width) => {
        player.x = match[N.x_scrim] - depth * dir;
        player.y = match[N.y_scrim] + spread(f, width, side, match[N.y_scrim]);
      };
      if (number === 1) {
        put(f.under ? 40 : 100, 0);
        if (f.under) draw(player, [[-3.2, 0]], 1, dir); else player[N.my_route] = NO_ROUTE;
        return;
      }
      const job = jobs[number];
      if (!job) return;
      const route = routes[FIVE.indexOf(job)], [depth, width] = f[job];
      put(depth, width);
      player[N.te_blocking] = BLOCKS.includes(route);
      // A lead blocker goes through the hole ahead of the runner (see leadBlock in 20-plays.js).
      player.brbLead = route.startsWith('lead') ? { hit: false } : null;
      if (N.my_route_name) player[N.my_route_name] = DEEP[route] ? `route_${DEEP[route]}` : 'route_hitch';
      const outside = (Math.sign(width) || 1) * side;                  // which way his sideline is
      draw(player, ROUTES[route], -outside, dir);
    }

    let warned = false;
    const safe = (fn) => { try { fn(); } catch (e) { if (!warned) { warned = true; console.warn('[brb] playbook error, using the game\'s play', e); } play = null; } };
    const follow = (key, change) => {
      const original = window[key];
      window[key] = function (self) {
        const result = original.apply(this, arguments);
        safe(() => change(self));
        return result;
      };
    };
    follow(lineUp, (player) => {
      const match = inst(controllerId);
      if (player[N.inum] === 1) play = window.__brb && !match[N.kicking] && !practiceMode() ? choose(match) : null;
      player.brbLead = null;
      if (play) place(player, match);
    });
    const app = new RegExp(`(\\d+)\\s*\\)\\.${N.gamepractice}\\b`).exec(line);   // the game's own training drills keep their plays
    const practiceMode = () => { try { return !!app && !!inst(Number(app[1]))[N.gamepractice]; } catch (e) { return false; } };

    // Now that he has his own name and ratings, change what he does this play.
    let handoffs = [];                       // everyone who can take a handoff, with his real position
    follow(roster, (player) => {
      if (player[N.offense] === false) return;
      if (player[N.inum] === 1) handoffs = [];
      // The game only shows the initials of receivers and tight ends who run a route. Show everyone's but the QB's.
      const name = /^(.)\.(.)/.exec(player[N.pos_name] || '');
      if ((on('plays') || play) && name && FIVE_NUMBERS.includes(player[N.inum]) && N.pos_name3) player[N.pos_name3] = name[0];
      if (inst(controllerId)[N.kicking]) return;                       // the last play is still kept here, and would make the returner a running back
      const job = play && play.jobs[player[N.inum]];
      if (!job) return;
      if (job === 'RB' && play.f.out) player[N.position] = 4;          // covered like a receiver, and no handoff
      if (play.f.ball === job && player[N.position] !== POS_BLOCKER) {
        handoffs.push({ player, position: player[N.position] });
        player[N.position] = POS_RB;
      }
      if (job === 'RB' && !play.f.out) handoffs.push({ player, position: 4 });
    });
    // The game hands the ball to every running back in turn. With two, only the one you tapped should get it.
    if (touch) {
      follow(touch.key, (ball) => {
        if (handoffs.length < 2 || ball[N.state] !== BALL_HANDOFF) return;
        const { x, y } = touch.spot(), gap = ({ player }) => Math.hypot(player.x - x, player.y - y);
        handoffs.sort((a, b) => gap(a) - gap(b)).slice(1).forEach((h) => { h.player[N.position] = h.position; });
        handoffs = [];
      });
    } else {
      console.warn('[brb] handoff not found: only the running back can take one');
      for (const f of Object.values(FORMATIONS)) delete f.ball;
    }

    // Cornerbacks line up in fixed spots. Put them across from the widest man on their side, or if nobody is out
    // there, over the next man on the loaded side.
    if (defend) follow(defend, (player) => {
      if (!play || player[N.position] !== POS_CORNER || (player[N.inum] !== 8 && player[N.inum] !== 9)) return;
      const { f, side } = play, mine = player[N.inum] === 8 ? -1 : 1, middle = inst(controllerId)[N.y_scrim];
      const spots = FIVE.map((job) => f[job]).filter(([depth]) => depth < 60).map(([, width]) => spread(f, width, side, middle)).sort((a, b) => Math.abs(b) - Math.abs(a));
      const here = spots.filter((y) => y * mine > 70), there = spots.filter((y) => y * mine < -70);
      const y = here.length ? here[0] : there[1];
      if (y !== undefined) player.y = clamp(middle + y, LEFT, RIGHT);
    });
    console.log(`[brb] playbook installed: ${all.length} plays, ${Object.keys(FORMATIONS).length} formations, ${Object.keys(ROUTES).length} routes`);
  }

  // My plays: up to three plays you design (see src/menu/73-my-plays.js). Your coaches and QB unlock them, and each
  // can be called once per game. Ratings are in half stars, as the game keeps them: 8 is 4 stars, 10 is 5.
  const UNLOCKS = [{ oc: 8 }, { qb: 8 }, { oc: 10, qb: 10 }];
  const OFFENSE_COACH = 102, PLAY_ON = 0;              // the ball before the snap
  const RUNS = ['dive', 'offtackle', 'sweep', 'stretch'];
  const TREE = ['flat', 'slant', 'quickout', 'drag', 'hitch', 'curl', 'comeback', 'out', 'dig', 'cross', 'post', 'corner', 'go', 'bubble'];

  // What a player can be asked to do from where he lines up.
  function choices(f, job) {
    const back = f[job][0] >= 60;
    if (job === 'RB') return f.out ? TREE : ['flat', 'swing', 'wheel', 'check', ...RUNS.filter((r) => r !== 'stretch' || f.RB[1])];
    if (back) return ['flat', 'swing', 'wheel', 'check', 'drag', 'go', 'lead', 'leadout', ...(f.ball === job ? ['dive', 'sweep'] : [])];
    return [...TREE, 'block'];
  }

  // The game's own functions for these, found before the mod wraps any of them.
  function findTeam(N) {
    const wanted = {
      setUp: null,                                                                                // sets up a play
      coach: new RegExp(`\\.${N.pmap} = (\\w+)\\(\\w+,\\s*\\w+,\\s*${OFFENSE_COACH}\\)`),          // (self, other, job)
      starter: new RegExp(`\\.${N.pmap} = (\\w+)\\(\\w+,\\s*\\w+,\\s*10,\\s*1\\)`),               // (self, other, position, nth)
      sprite: new RegExp(`,\\s*(\\d+),\\s*\\w+\\(\\w+\\.${N.pmap},\\s*"rating"\\)`),              // the star rating picture
      read: null,                                                                                 // reads a player's record
    };
    const team = {}, sources = [], popups = {};
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      sources.push(s);
      for (const [, id] of s.matchAll(/"PopUps",\s*(\d+)/g)) popups[id] = (popups[id] || 0) + 1;
      if (s.includes('"s_set_up_play: difficulty')) team.setUp = k;
      if (fn.length === 2 && s.includes('is not a valid map reference')) team.read = team.read || k;
      for (const name of ['coach', 'starter', 'sprite']) if (!team[name]) { const m = wanted[name].exec(s); if (m) team[name] = m[1]; }
    }
    team.starter = findStarter() || team.starter;
    const stars = new RegExp(`,\\s*${team.sprite},\\s*(\\w+)\\(\\w+,\\s*\\w+,\\s*\\w+\\.${N.pmap}\\)`);
    for (const s of sources) { const m = stars.exec(s); if (m) { team.stars = m[1]; break; } }
    // What the game's question boxes are made of (4th down or punt, and so on): their most common parts.
    team.popups = Object.keys(popups).sort((a, b) => popups[b] - popups[a]).slice(0, 4).map(Number);
    return team;
  }

  function installMyPlays(N, inst, controllerId, team) {
    const book = window.__brb && window.__brb.playbook, practice = window.__brb && window.__brb.practice;
    const lost = ['setUp', 'coach', 'starter', 'read', 'stars'].find((name) => !team[name]);
    if (!book || lost) { console.warn('[brb] my plays is unavailable:', lost || 'no playbook'); return; }
    book.choices = (formation, job) => choices(FORMATIONS[formation], job);
    book.unlocks = UNLOCKS;
    // Your coordinator's and starting QB's ratings, or null with no career loaded or nobody in the job.
    book.ratings = () => {
      const me = {}, found = { oc: null, qb: null };
      try { const c = window[team.coach](me, me, OFFENSE_COACH); if (c !== -4 && c !== undefined) found.oc = Math.floor(window[team.read](c, 'rating')); } catch (e) { /* no career yet */ }
      try { const q = window[team.starter](me, me, POS_QB, 1, window.__brb.gameNow()[N.roster]); if (q !== -4 && q !== undefined) found.qb = Math.floor(window[team.stars](me, me, q)); } catch (e) { /* no career yet */ }
      return found;
    };
    book.unlocked = (n, { oc, qb } = book.ratings()) => oc >= (UNLOCKS[n].oc || 0) && qb >= (UNLOCKS[n].qb || 0);
    // A saved play that still makes sense (the lists above can change between versions).
    book.valid = (p) => !!p && !!FORMATIONS[p.formation] && Array.isArray(p.routes) && p.routes.length === FIVE.length
      && p.routes.every((r, i) => choices(FORMATIONS[p.formation], FIVE[i]).includes(r));

    const asking = () => team.popups.some((id) => { try { return !!inst(id); } catch (e) { return false; } });   // throws if there is none

    let used = new Set();
    book.newGame = () => { used = new Set(); };
    const saved = (n) => { const p = window.__brb.myPlays()[n]; return book.valid(p) ? p : null; };
    const lineUpAs = (n) => {
      const p = saved(n), match = inst(controllerId);
      book.called = { ...p, slot: n + 1, f: FORMATIONS[p.formation], name: `my play ${n + 1}`, side: p.flip ? -1 : 1 };
      try { window[team.setUp](match, match, true); } finally { book.called = null; }   // true: as an audible, but it costs none
    };
    // Runs a few times a second: notices the snap, and says which plays can be called right now.
    book.calls = () => {
      if (!on('myPlays')) return [];
      try {
        const match = inst(controllerId), state = (inst(window.global[N.master_ball]) || NO_BALL)[N.state], mine = book.play && book.play.slot;
        if (mine && state > 1 && !practice.active) used.add(mine);
        if (state !== PLAY_ON || Number(match[N.state]) !== PLAYING || match[N.kicking] || match[N.down] >= 99 || asking()) return [];
        const ratings = book.ratings();
        return UNLOCKS.map((_, n) => ({ n, on: mine === n + 1, used: used.has(n + 1), locked: !book.unlocked(n, ratings) })).filter((c) => saved(c.n));
      } catch (e) { return []; }
    };
    book.snapped = () => { try { return Number((inst(window.global[N.master_ball]) || NO_BALL)[N.state]) !== PLAY_ON; } catch (e) { return true; } };
    book.call = (n) => {
      const c = book.calls().find((x) => x.n === n);
      if (c && !c.on && !c.used && !c.locked) lineUpAs(n);
    };
    // In practice, resetting runs your play again.
    const reset = practice.reset;
    if (reset) practice.reset = () => {
      const p = book.play;
      if (p && p.slot && saved(p.slot - 1)) book.called = p;
      try { reset(); } finally { book.called = null; }
    };
  }

  // Catches: LEGEND's broken up passes, WEATHER's wet ball, and the badges that win or reach a ball. A breakup shows the
  // defender going up and knocking it away. One roll per throw and receiver.
  const CONTESTED = 18;                // px: a defender this close is on top of him
  const AT_THE_BALL = 26;              // px: and this close to the ball he can get a hand on it
  const KNOCKED_DOWN = 0.35;           // LEGEND: how many of the defense's interceptions become a broken up pass instead
  const NORMAL_REACH = 19;             // px: about how far anyone catches from
  const SURE_REACH = 15, LOOK_AHEAD = 25;   // px: anyone catches a ball this close. Ticks: how far ahead he sees one coming
  const OVERHEAD = 30, HIGHEST = 90;   // px: a ball above this is too high for anyone, and above the second even with a badge
  const MOSS_WINS = 0.8;               // how many 50/50 balls he takes from the man on him that he would have lost
  const MOSS_GUARDS = 0.8, GUARDS_WITHIN = 45;   // how many picks by a man this close to him (px) he knocks loose
  const ONE_HAND_HOLDS = 0.3;          // how many one hand catches nobody can break up
  const TOO_LOW = 12, DIVING = 5;      // px and the game's number for a dive: not a ball he can go up for
  const SWAT = 3, BATTED_DOWN = 0.7;   // px a tick: how hard a broken up pass is hit down, and how many of LEGEND's are. The others pop up
  const LEAP = 10;                     // the game's number for jumping
  function installCatching(N, inst, hooks, legend, badges, weather) {
    const { catching, tipped, bump, drop, safe } = hooks;
    if (!catching || !tipped) return;
    let rolls = new Map();             // receiver -> his luck on this throw
    const rollOf = (p) => { if (!rolls.has(p)) rolls.set(p, { luck: Math.random(), grip: Math.random(), jump: Math.random(), last: Infinity, save: null }); return rolls.get(p); };
    const markOn = (p) => {            // the defender who is on him and at the ball, or null
      const foe = p[N.nearest_opp] > 0 ? inst(p[N.nearest_opp]) : null;
      return foe && Math.hypot(foe.x - p.x, foe.y - p.y) < CONTESTED && foe[N.balldist] < AT_THE_BALL ? foe : null;
    };
    // Is the ball on its way into his hands? Then he waits for it. Where it was next to him a tick ago says where it is going.
    function comingToHim(p, ball, roll) {
      const was = roll.at, now = roll.at = { x: ball.x - p.x, y: ball.y - p.y, high: ball[N.height], rise: was ? ball[N.height] - was.high : 0 };
      if (!was) return true;                                            // the first look: wait one tick
      const dx = now.x - was.x, dy = now.y - was.y, fall = Math.min(0, now.rise - was.rise);
      for (let t = 1; t <= LOOK_AHEAD; t++) {
        const high = now.high + now.rise * t + fall * t * (t + 1) / 2;
        if (high < 0) return false;
        if (high <= OVERHEAD && Math.hypot(now.x + dx * t, now.y + dy * t) < SURE_REACH) return true;
      }
      return false;
    }
    const swat = (p) => { const mod = window.__brb; if (mod.swat) mod.swat(p); else leap(p); };
    const leap = (p) => { if (CAN_MOVE.includes(p[N.anim])) window[hooks.setAnim](p, p, LEAP); };

    const original = window[catching];
    window[catching] = function (self) {
      const plan = safe(() => {
        const ball = hooks.ball();
        if (ball[N.state] !== BALL_IN_AIR) { if (rolls.size) rolls = new Map(); return null; }
        if (!hooks.mine(self) || hooks.match()[N.kicking]) return null;
        const reach = badges.reach(self), far = self[N.balldist], roll = rollOf(self);
        const leaving = far > roll.last;
        roll.last = far;
        roll.save = null;
        // A badge's extra reach is only for a ball he can't get the normal way: it is going past him, or the man on him has
        // his hands on it already.
        const high = ball[N.height];                                       // too wide, or going over his head
        const foe = reach > 1 ? markOn(self) : null, robbed = foe && foe[N.balldist] < SURE_REACH, coming = reach > 1 && comingToHim(self, ball, roll);
        const stretch = reach > 1 && (far > NORMAL_REACH + 2 || high > OVERHEAD) && far < NORMAL_REACH * reach && high < HIGHEST && (robbed || (!coming && (leaving || high < 6)));
        roll.stretch = stretch;
        return { ball, stretch, roll };
      }, null);
      if (!plan) return original.apply(this, arguments);
      const { ball, stretch } = plan, was = [self[N.balldist], ball[N.height]];
      if (stretch) { self[N.balldist] = 8; ball[N.height] = 25; }          // inside his normal catch
      let result;
      try { result = original.apply(this, arguments); } finally { if (stretch) [self[N.balldist], ball[N.height]] = was; }
      safe(() => { if (ball[N.holder] === self.id && ball[N.state] === BALL_CARRIED) badges.caught(self, stretch, plan.roll.save); });
      return result;
    };

    // MOSS: does he win a 50/50 ball? Only one thrown where he can go up for it.
    function wins(p) {
      const roll = rollOf(p);
      if (!badges.has(p, 'moss') || p[N.anim] === DIVING || hooks.ball()[N.height] < TOO_LOW || roll.jump > MOSS_WINS) return null;
      roll.won = 'moss';
      return 'moss';
    }

    // MOSS on a ball he can't win: he gets an arm in, and it is only a broken up pass.
    const guarded = (foe) => rollOf(foe).jump < MOSS_GUARDS && [...rolls.keys()].some((p) => hooks.mine(p) && badges.has(p, 'moss') && Math.hypot(p.x - foe.x, p.y - foe.y) < GUARDS_WITHIN);

    // The defender goes up and gets a hand on it. Mostly he swats it into the ground, so nobody gets a second chance at it.
    function knockAway(p, foe) {
      const ball = hooks.ball();
      window[bump](p, p);
      window[drop](foe, foe, false);
      if (!legend.active() || Math.random() < BATTED_DOWN) {
        ball[N.velocity] = 1.5 + Math.random();
        ball[N.zvel] = -SWAT;
      }
      swat(foe);
      badges.say('BROKEN UP', 'them', foe);
    }
    const check = window[tipped];
    window[tipped] = function (self, other) {
      const verdict = safe(() => {
        if (hooks.ball()[N.state] !== BALL_IN_AIR || hooks.match()[N.kicking]) return null;
        const harder = legend.active();
        if (self[N.offense] === false) {                          // his check can run before the receiver's: a badge gets first go
          for (const man of [...rolls.keys()]) {
            if (hooks.mine(man) && man[N.balldist] < NORMAL_REACH && Math.hypot(man.x - self.x, man.y - self.y) < AT_THE_BALL && wins(man)) return 'his';
          }
        }
        if (self[N.offense] === false) {
          if (harder && rollOf(self).luck < KNOCKED_DOWN) return 'defended';
          if (guarded(self)) return 'defended';
          rollOf(self).slipped = weather.losesPick(rollOf(self).grip);
          return rollOf(self).slipped ? 'wet' : null;
        }
        if (!hooks.mine(self)) {                                  // a receiver who isn't on your roster can only drop a wet ball
          rollOf(self).slipped = weather.drops(1, rollOf(self).grip);
          return rollOf(self).slipped ? 'wet' : null;
        }
        if (rollOf(self).stretch && rollOf(self).jump < ONE_HAND_HOLDS) return 'hold';                   // out of the defender's reach
        const roll = rollOf(self), foe = markOn(self), skill = clamp(self[N.skill] || 1, 1, 12);
        const lose = harder && foe ? clamp(0.6 - 0.05 * (skill - 5), 0.25, 0.75) : 0;      // 35% for a 10
        const beaten = foe && (roll.luck < lose || foe[N.balldist] < self[N.balldist]);    // the game's own rule for a breakup
        const badge = (beaten || roll.won) && wins(self);
        if (badge) { roll.save = badge; return 'hold'; }
        if (roll.luck < lose) return foe;
        if (badges.has(self, 'grip')) {                           // only a defender can take it from him
          if (weather.drops(skill, roll.grip)) roll.save = 'grip';
          return foe && foe[N.balldist] < self[N.balldist] ? foe : 'hold';
        }
        roll.slipped = weather.drops(skill, roll.grip);
        return roll.slipped ? 'wet' : null;
      }, null);
      if (verdict === 'hold') return false;
      if (verdict === 'his') { safe(() => leap(self)); return true; }       // the defender goes up and comes down with nothing
      if (verdict === 'wet') {
        window[bump](self, other);
        window[drop](self, other, false);
        badges.say(rollOf(self).slipped, 'them', self);
        return true;
      }
      if (verdict) {
        safe(() => { if (verdict === 'defended') knockAway(self, self); else knockAway(self, verdict); });
        return true;
      }
      const lost = check.apply(this, arguments);
      // The game's own breakups look like a drop. Show who did it: a defender who can't hold on to it, or the man on the receiver.
      if (lost) safe(() => {
        const foe = hooks.match()[N.kicking] ? null : self[N.offense] === false ? self : hooks.mine(self) ? markOn(self) : null;
        if (foe && legend.active()) knockAway(self, foe); else if (foe) swat(foe);
      });
      return lost;
    };
  }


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

  // WEATHER: more games with rain, snow or wind, decided by the city and the week as the game does, and it matters more.
  // Rain: LONG PASS stops helping (with it off throws are even shorter), passes miss a little, a few drops. It is slippery for
  // the defense too: interceptions get dropped and tacklers slide off the ball carrier.
  // Snow: both teams are slower and tire fast, and the rest is like rain but less.
  // Wind: high throws drift, and the aiming dots show it.
  // The other team's drives suffer too (28-legend.js).
  const RAIN = 1, SNOW = 2, WINDY_DAY = 0.12;
  const ARM = { rain: 0.9, snow: 0.92 };      // throw power. 0.9 is about 17% less distance. rain: only with LONG PASS off
  const MISS = { [RAIN]: 0.6, [SNOW]: 0.35 };    // how far off passes are, times MISS_BY
  const MISS_BY = [4.5, 0.2], SHORT = 0.04;   // degrees at accuracy 0, less per point of accuracy. And how much too short or long
  const SNOW_SPEED = 0.85;
  const WINDED = 12.5;                        // snow: points of stamina the ball carrier loses, so he slows down while he runs
  const TIRED = 0.005;                        // snow: speed everyone loses each quarter, per point of stamina below 12
  const DROPS = { [RAIN]: 1, [SNOW]: 0.5 };   // how many catches are dropped, times dropChance
  const MOST_DROPS = { [RAIN]: 3, [SNOW]: 2 };                                // and never more than this in a game
  const dropChance = (skill) => clamp(0.23 - 0.01 * skill, 0.11, 0.22);       // 13% for a 10, 18% for a 5: 2 or 3 in a rainy game
  const LOST_PICKS = { [RAIN]: 0.4, [SNOW]: 0.2 };                            // how many interceptions the defense drops
  const MISSED = { [RAIN]: 0.2, [SNOW]: 0.1 };                                // how often the first tackler slides off the ball carrier
  const LOOSE_TIME = 450;                     // ms he then can't be brought down
  // How far the wind moves a pass each tick, in px: more the higher it is (ALOFT per px), but a low one feels it too (LOW).
  // BREEZE is what any wind does, GUST what each point adds. Sideways on a 55 yard throw: about 6 yards in a wind of 1, 10 in a
  // wind of 5. On a 27 yard throw: about 1.5 and 2.5, and 4 in the worst wind (9).
  const BREEZE = 0.0032, GUST = 0.0008, LOW = 95, ALOFT = 0.6;
  const windPush = (wind, height) => (height > 1 ? (BREEZE + GUST * wind) * (LOW + ALOFT * height) : 0);
  // For drawing it: how hard this wind pushes next to the worst one (9), 0 to 1. A wind of 1 is already 0.38.
  const windShare = (wind) => (wind > 0 ? (BREEZE + GUST * wind) / (BREEZE + GUST * 9) : 0);
  // How many yards it moves a 40 yard pass thrown across it.
  const PASS = 800;                    // px
  let passSpeed = 0;
  function windYards(wind) {
    if (!passSpeed) { let lo = 0, hi = 40; for (let i = 0; i < 25; i++) { const mid = (lo + hi) / 2; if (carry(mid) < PASS) lo = mid; else hi = mid; } passSpeed = lo; }
    return wind > 0 ? Math.round((carry(passSpeed, (height) => windPush(wind, height)) - carry(passSpeed)) / 20) : 0;
  }
  const SLIPPED = 1.6;                 // degrees a pass slipped before a sign says so
  function installWeather(N, hooks, team, badges) {
    const practice = window.__brb && window.__brb.practice;
    const say = (words, spot) => { const mod = window.__brb; if (mod && mod.pop) mod.pop(words, 'them', () => spot); };
    let dropped = { match: null, count: 0 };   // your receivers' drops this game
    let accuracy = 1, flying = false;           // your quarterback's, and is a pass in the air
    const kind = () => { const sky = on('weather') && !practice.active && hooks.weather(); return sky ? Number(sky[N.type]) : 0; };     // practice is always dry
    const create = hooks.create && window[hooks.create];
    if (create && team.read) window[hooks.create] = function (x, y, layer, object) {
      if (object !== hooks.weatherId || !on('weather') || practice.active) return create.apply(this, arguments);
      // The object looks up the city's rain and snow as it is made, and removes itself on a clear day.
      const read = window[team.read], game = hooks.game(), year = game && game[N.year];
      const make = (sure) => {
        window[team.read] = (map, key) => (key === 'op_weather' ? 1 : sure && key === 'rainfall' ? 1000 : read(map, key));
        try { if (game && year === 1) game[N.year] = 2; return create.apply(this, arguments); }   // the game keeps the first season dry
        finally { window[team.read] = read; if (game) game[N.year] = year; }
      };
      let made = make(false);
      if (!hooks.weather(true)) made = make(false);                    // a second chance: about twice as many games
      if (!hooks.weather(true) && Math.random() < WINDY_DAY) {
        made = make(true);
        const sky = hooks.weather(true);
        if (sky) { sky[N.type] = 0; sky[N.wind] = 6 + Math.floor(Math.random() * 4); }
      }
      return made;
    };
    hooks.after(hooks.setUpPlayer, (p) => {
      if (Number(p[N.position]) === POS_QB && hooks.mine(p)) accuracy = Number(p[N.skill]) || 1;
      if (kind() !== SNOW) return;
      const stamina = clamp(Number(p[N.stamina]) || 1, 1, 12), quarter = clamp(Number(hooks.match()[N.quarter]) || 1, 1, 5);
      p[N.my_accel] *= SNOW_SPEED * (1 - TIRED * (12 - stamina) * (quarter - 1));
      p[N.stamina] = stamina - WINDED;
    });
    // The pass has just left his hand: a wet or frozen ball does not go quite where he aimed.
    function slip(ball) {
      const thrown = ball[N.state] === BALL_IN_AIR;
      if (thrown && !flying && !badges.steady() && !hooks.match()[N.kicking]) {
        const much = MISS[kind()] || 0, luck = () => Math.random() + Math.random() - 1;       // mostly near 0
        const skill = clamp(accuracy, 1, 12);
        const off = luck() * 1.5 * much * (MISS_BY[0] - MISS_BY[1] * skill);
        ball[N.direc] += off;
        if (Math.abs(off) > SLIPPED) say('BAD GRIP: OFF TARGET', { x: ball.x, y: ball.y });
        ball[N.velocity] *= 1 + luck() * much * SHORT;
      }
      flying = thrown;
    }
    // How far the wind moves a pass each tick, by how high it is. null: not at all.
    const push = (sky) => (sky[N.wind] > 0 && !badges.steady() ? (height) => windPush(sky[N.wind], height) : null);
    const fly = hooks.fly && window[hooks.fly];
    if (fly) window[hooks.fly] = function (ball) {
      if (!arguments[2]) hooks.safe(() => slip(ball));
      const sky = hooks.safe(() => !practice.active && (on('weather') || badges.icy()) ? hooks.weather() : null, null);
      if (!sky) return fly.apply(this, arguments);
      const wind = sky[N.wind], kick = hooks.match()[N.kicking];
      if (kick && badges.icy()) {                                  // his kicks ignore the wind
        sky[N.wind] = 0;
        try { return fly.apply(this, arguments); } finally { sky[N.wind] = wind; }
      }
      const result = fly.apply(this, arguments);
      const blow = !kick && on('weather') && (arguments[2] || hooks.ball()[N.state] === BALL_IN_AIR) && push(sky);
      if (blow) {
        const far = blow(ball[N.height]), angle = sky[N.wind_dir] * Math.PI / 4;
        ball.x += Math.cos(angle) * far;
        ball.y -= Math.sin(angle) * far;
      }
      return result;
    };
    // A wet or icy ball carrier: the first man to hit him can slide off and go down instead.
    const setAnim = hooks.setAnim && window[hooks.setAnim];
    let loose = { man: null, until: 0 };
    if (setAnim) window[hooks.setAnim] = function (self, other, anim) {
      const slid = anim === ANIM_DOWN && self && hooks.safe(() => {
        const ball = hooks.ball();
        if (!ball || ball[N.state] !== BALL_CARRIED || ball[N.holder] !== self.id) return false;
        if (loose.man === self && performance.now() < loose.until) return true;
        const chance = MISSED[kind()];
        if (!chance || !self.brbPlay || self.brbPlay.slick) return false;
        const near = other && other !== self ? other : self[N.nearest_opp] > 0 ? hooks.inst(self[N.nearest_opp]) : null;
        if (!near || (near[N.offense] !== false) === (self[N.offense] !== false) || Math.hypot(near.x - self.x, near.y - self.y) > 40) return false;
        self.brbPlay.slick = true;                                   // one roll a play
        if (Math.random() >= chance) return false;
        loose = { man: self, until: performance.now() + LOOSE_TIME };
        if (window.__brb && window.__brb.pop) window.__brb.pop('SLIPPERY: MISSED TACKLE', 'them', () => ({ x: near.x, y: near.y }));
        near[N.tackling] = -4;
        setAnim(near, self, ANIM_DOWN);
        return true;
      }, false);
      if (!slid) return setAnim.apply(this, arguments);
      self[N.tackling] = -4;                                         // nobody
      self[N.tacklecount] = 0;
      if (self[N.anim] === ANIM_ENGAGED) setAnim(self, self, 0);
      return undefined;
    };
    // For the sign at the top of the screen before the snap, and during a replay.
    if (window.__brb) window.__brb.sky = () => {
      if (!on('weather') || practice.active) return null;
      try {
        const sky = hooks.weather(), match = hooks.match();
        if (!sky || !match) return null;
        if (!(window.__brb.replaying && window.__brb.replaying()) && (match[N.kicking] || match[N.down] >= 99 || hooks.ball()[N.state] > 2)) return null;
        const wind = Number(sky[N.wind]);
        return { type: Number(sky[N.type]), wind, dir: Number(sky[N.wind_dir]), share: windShare(wind), yards: badges.steady() ? 0 : windYards(wind) };
      } catch (e) { return null; }
    };
    const safeKind = () => hooks.safe(kind, 0);
    return {
      long: () => on('longThrow') && safeKind() !== RAIN,                    // does LONG PASS help right now?
      arm: () => { const now = safeKind(); return now === SNOW ? ARM.snow : now === RAIN && !on('longThrow') ? ARM.rain : 1; },
      // The part of the wind that helps (+) or holds back (-) a pass this way, for carry().
      wind: (dx, dy) => hooks.safe(() => {
        const sky = on('weather') && !practice.active && hooks.weather(), blow = sky && push(sky);
        if (!blow) return null;
        const angle = sky[N.wind_dir] * Math.PI / 4, along = (Math.cos(angle) * dx - Math.sin(angle) * dy) / (Math.hypot(dx, dy) || 1);
        return (height) => blow(height) * along;
      }, null),
      // Does he drop this one? luck: his roll for this throw, 0 to 1.
      drops: (skill, luck) => {
        const now = kind(), match = hooks.match();
        if (dropped.match !== match) dropped = { match, count: 0 };
        if (!(luck < dropChance(skill) * (DROPS[now] || 0)) || dropped.count >= MOST_DROPS[now]) return null;
        dropped.count++;
        return now === SNOW ? 'COLD HANDS' : 'WET BALL';
      },
      // Does the defender drop an interception?
      losesPick: (luck) => { const now = kind(); return luck < (LOST_PICKS[now] || 0) ? (now === SNOW ? 'COLD HANDS' : 'WET BALL') : null; },
    };
  }
  // Practice: a normal match that is never saved. The clock is held, and each of your plays is set
  // up at the chosen yard line, down and distance (or plays on from there, if dynamic).
  const TOUCHDOWN = 1, KICK_GOOD = 6, KICK_BAD = 7;   // the game's numbers for how a possession ended
  const FIELD_GOAL = 1;                               // the kind of kick to set up (2 is an extra point)
  const KEPT = ['down', 'scrimmage', 'yards'];        // what a reset puts back
  function installPractice(N, inst, controllerId) {
    const practice = window.__brb && window.__brb.practice;
    if (!practice) return;
    const key = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && source(fn).includes('"s_set_up_play: difficulty');
    });
    if (!key) { console.warn('[brb] play setup not found: practice is unavailable'); return; }
    const hold = (match) => {
      match[N.quarter] = 1;
      match[N.minutes] = 2;
      match[N.seconds] = 0;
      match[N.audibles] = 5;                       // unlimited new plays
    };
    // Every player asks for a skin colour; the scout team's is white.
    const skinKey = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 3 && /\(238, 195, 154\)/.test(source(fn));
    });
    if (skinKey) {
      const skin = window[skinKey];
      window[skinKey] = function (player) {
        if (!practice.active || !player || player[N.offense] !== false) return skin.apply(this, arguments);
        if (N.cleats) player[N.cleats] = [1, 1, 1];     // each player has his own shoes, black by default
        return 0xffffff;
      };
    }
    // Nothing in practice counts, so don't announce achievements or records either.
    for (const k of Object.keys(window)) {
      const award = read(window, k);
      if (typeof award !== 'function' || !/"ui_(Achievement|NewRecord)"/.test(source(award))) continue;
      window[k] = function () { return practice.active ? undefined : award.apply(this, arguments); };
    }
    whiteMasks(N, practice);
    const thinOut = playerRemover(N, practice);
    let before = null;                              // the match as the current play began, for a reset
    // Run the same play again, whatever is happening. Settings changed since then apply too.
    practice.reset = () => {
      const match = inst(controllerId);
      if (!practice.playing || !before) return;
      for (const name of KEPT) match[N[name]] = before[name];
      const alarms = match[N.alarm];                // the timers that would have moved on from this play
      if (Array.isArray(alarms)) alarms.fill(-1);
      if (Number(match[N.state]) === REPLAYING) match[N.state] = PLAYING;
      window[key](match, match, true);
    };
    const kickKey = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 3 && source(fn).includes('"s_set_up_fieldgoal"');
    });
    if (!kickKey) console.warn('[brb] field goal setup not found: no kicking practice');
    const original = window[key];
    window[key] = function (match) {
      if (practice.active) {
        practice.playing = true;
        try {
          hold(match);
          if (N.possession && N.human_team) match[N.possession] = match[N.human_team];
          const drive = practice.mode === 'dynamic';
          // Static: every play from the chosen spot. Dynamic: only the first play of a drive.
          if (!drive || practice.fresh) {
            match[N.down] = drive ? practice.down : 1;
            match[N.scrimmage] = practice.spot - 50; // the game counts yards from midfield
            match[N.yards] = Math.min(drive ? practice.togo : 10, 100 - practice.spot);
          }
          practice.fresh = false;
        } catch (e) { console.warn('[brb] could not set up the practice play', e); }
        before = { spot: practice.spot };
        for (const name of KEPT) before[name] = match[N[name]];
        practice.snapAt = 0;
        if (practice.mode === 'kicking' && kickKey) return window[kickKey](match, match, FIELD_GOAL);
        const result = original.call(this, match, arguments[1], true);   // true: don't ask to punt or kick on 4th down
        thinOut();
        return result;
      }
      return original.apply(this, arguments);
    };
    // Touchdowns, turnovers, failed 4th downs and safeties all end in one function, which adds the
    // points, asks about the conversion and hands over the ball. In practice your touchdowns count six
    // and field goals three, with no conversion, nothing else scores, and there is just another play.
    const overKey = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 3 && source(fn).includes('"matchmsg_PATor2"');
    });
    if (overKey) {
      const over = window[overKey];
      window[overKey] = function (self, other, reason) {
        if (!practice.playing) return over.apply(this, arguments);
        const match = inst(controllerId), mine = Number(match[N.human_team]);
        if (reason === TOUCHDOWN && Number(match[N.possession]) === mine) match[N.team_score][mine] += 6;
        if (practice.mode === 'kicking' && practice.stats && (reason === KICK_GOOD || reason === KICK_BAD)) {
          const s = practice.stats, from = 114 - before.spot;
          s.kicks += 1;
          if (reason === KICK_GOOD) { s.kicked += 1; s.kickLongest = Math.max(s.kickLongest, from); match[N.team_score][mine] += 3; }
        }
        practice.fresh = true;
        return window[key](match, other, true);
      };
    } else console.warn('[brb] end of possession not found: practice will keep score');
    const mapKey = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 2 && source(fn).includes('is not a valid map reference');
    });
    // The record holding your career, teams and uniforms. Its number differs between builds, so
    // read it from the game's own code.
    let careerId = null;
    const career = new RegExp(`\\(\\s*\\w+,\\s*\\w+,\\s*(\\d+)\\s*\\)\\.${N.col_shirt_home}\\b`);
    for (const k of Object.keys(window)) {
      const fn = read(window, k), found = typeof fn === 'function' && career.exec(source(fn));
      if (found) { careerId = Number(found[1]); break; }
    }
    if (careerId === null) console.warn('[brb] uniforms not found: the scout team keeps its own look');
    if (!mapKey) console.warn('[brb] team names not found: the scout team keeps its own name');
    // Practice stats: the game adds each play to its players' records, so count what it adds. A catch and a pick are booked by
    // another function than the rest. Both are looked for now: later the mod's own hooks hide the code that calls them.
    const setters = new Set();
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      for (const m of source(fn).matchAll(/(\w+)\([^;"{}]*"stat_(?:complete|int)"\s*,/g)) {
        const set = read(window, m[1]);
        if (typeof set === 'function' && set.length === 3) setters.add(m[1]);
      }
    }
    function countStats(lookUp) {
      if (!setters.size) { console.warn('[brb] stat records not found: practice has no stats'); return; }
      const stats = practice.stats = { attempts: 0, complete: 0, yards: 0, touchdowns: 0, longest: 0, int: 0, sacked: 0, rush_attempts: 0, rush_yards: 0, rush_touchdowns: 0,
        kicks: 0, kicked: 0, kickLongest: 0 };
      const sacked = () => {
        const ball = (inst(window.global[N.master_ball]) || NO_BALL);
        return ball[N.state] !== BALL_WITH_QB && ball[N.state] !== BALL_IN_AIR && ball[N.holder] > 0 && inst(ball[N.holder])[N.position] === POS_QB;
      };
      let counting = false;                            // one setter may use another
      for (const k of setters) {
        const set = window[k];
        window[k] = function (record, name, value) {
          if (counting || !practice.playing || typeof name !== 'string' || !name.startsWith('stat_')) return set.apply(this, arguments);
          counting = true;
          try {
            const stat = name.slice(5), added = value - (lookUp(record, name) || 0);
            // Receivers have yards and touchdowns of their own: passing is the quarterback's record only.
            const passing = !stat.startsWith('rush_');
            // The game books a sack as a pass attempt that lost yards. Count it as a sack instead.
            if (passing && (stat === 'attempts' || stat === 'yards') && sacked()) {
              if (stat === 'attempts' && Number(lookUp(record, 'position')) === POS_QB) stats.sacked += 1;
            } else if (stat in stats && stat !== 'longest' && (!passing || Number(lookUp(record, 'position')) === POS_QB)) {
              stats[stat] += added;
              if (stat === 'yards') stats.longest = Math.max(stats.longest, added);
            }
          } catch (e) { /* not a player's record */ }
          // The game tires a player with every attempt. Practice is unlimited, so nobody tires.
          if (name.endsWith('attempts')) value = 0;
          try { return set.call(this, record, name, value); } finally { counting = false; }
        };
      }
    }
    // Called by the menu as practice starts. The lookup is one of the game's busiest functions, so it
    // is left alone outside practice.
    practice.begin = () => {
      if (!mapKey || careerId === null) return;
      const lookUp = window[mapKey];
      countStats(lookUp);
      let mine = null;
      window[mapKey] = function (map, key) {
        const found = lookUp(map, key);
        if (key !== 'tla') return found;
        // The match keeps its own copies of the teams, so tell yours apart by its name.
        if (!mine) try { mine = lookUp(inst(careerId)[N.myteam], 'tla'); } catch (e) { /* not on this screen */ }
        return mine && found !== mine ? 'PRC' : found;
      };
    };
    // Straight to a match, the way the game starts its own training: pick any other team, then change screens. Going through
    // the game's screens instead can get stuck on a story event, a bye week, the off-season or an advert.
    let pickTeam = null, goTo = null, matchRoom = 0, nextGame = null;
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn === 'function' && fn.length === 2 && source(fn).length < 1200 && source(fn).includes('"unplayed"') && !source(fn).includes('"week"')) nextGame = k;
      const m = !pickTeam && typeof fn === 'function' && fn.length === 2 && /^function[^{]*\{[\s{;]*[^;]*\.\w+ = 1;[\s;]*(\w+)\(\w+, ?\w+\);[\s;]*(\w+)\((\d+)\);[\s};]*$/.exec(source(fn));
      if (m) { [, pickTeam, goTo] = m; matchRoom = Number(m[3]); }
    }
    const preMatch = listed('rm_match', 20) === matchRoom ? listed('rm_pre_match', 20) : -1;
    if (!pickTeam) console.warn('[brb] match start not found: practice loads the slow way');
    // Whether a career is loaded: without one there is no team to practice with.
    practice.hasCareer = () => {
      if (!mapKey || careerId === null) return true;                     // can't tell, so let it try
      try { return !!window[mapKey](inst(careerId)[N.myteam], 'tla'); } catch (e) { return false; }
    };
    practice.jump = () => {
      if (!pickTeam || careerId === null) return false;
      const game = inst(careerId);
      // The pre-game screen also gives both teams their full kits. It needs a game still to play, which the off-season has not.
      const left = nextGame && preMatch >= 0 ? window[nextGame](game, game) : -1;
      if (left !== undefined && left !== null && Number(left) >= 0) { window[goTo](preMatch); return true; }
      window[pickTeam](game, game);
      window[goTo](matchRoom);
      return true;
    };
    practice.play = () => window[goTo](matchRoom);     // from the pre-game screen
    // Called once, before the kickoff: the other team kicks, so practice never opens with their drive.
    practice.receive = () => {
      const match = inst(controllerId);
      if (N.kickoffteam && N.possession && N.human_team) match[N.kickoffteam] = match[N.possession] = match[N.human_team] ? 0 : 1;
    };
    let checks = 0;
    setInterval(() => {
      if (!practice.active || (practice.playing && ++checks % 5)) return;   // once it is under way, twice a second will do
      try { const match = inst(controllerId); if (match) hold(match); } catch (e) { /* between plays */ }
      try {
        const game = inst(careerId);                 // throws on screens that don't have it
        scoutKit(N, game);
      } catch (e) { /* not on this screen */ }
    }, 100);
    // Follow each pass from the QB's hand to where it is caught or lands.
    let from = null;
    (function follow() {
      requestAnimationFrame(follow);
      if (!practice.playing) return;
      try {
        const ball = (inst(window.global[N.master_ball]) || NO_BALL);
        if (ball[N.state] === BALL_WITH_QB) practice.thrown = null;   // it stays up until the next snap
        if (ball[N.state] !== BALL_IN_AIR) { from = null; return; }
        if (from === null) from = ball.x;
        const yards = Math.round(Math.abs(ball.x - from) / 20);
        if (yards !== practice.thrown) { practice.thrown = yards; if (practice.show) practice.show(); }
      } catch (e) { from = null; }
    })();
    practice.ready = true;
  }

  // No defense and 7 on 7: the game lines up all 22 players, then some are taken off the field. In
  // 7 on 7 the center stays to snap and block, against at most two blitzing linebackers.
  // 5.5 AND 6 STARS, for your offense and kicker while BADGES is on. With a talent spotter coaching the offense, each of the
  // four limits of a player with 5 star potential goes up by 2: 10 is 12, 7 is 9. He levels up, and you spend his upgrades.
  // At all his new limits he has 6 stars, and 5.5 halfway there from 5. Those numbers are kept on the player in the career itself. Without the mod the
  // game reads anything above 10 as 10.
  const TOP_RATING = 12;
  const LIMIT_UP = 2;
  const FIVE_FROM = { 1: 36, 2: 33, 3: 32, 4: 33, 5: 34, 10: 36 };      // the game's 5 stars by position: his four ratings added up
  const HALF_STAR = 42, SIX_STARS = 45;      // the same for 5.5 and 6, for a player whose old limits nobody knows
  const RATINGS = ['skill', 'speed', 'strength', 'stamina'];
  const PRIME = 30;                          // the game's age limit too
  const GAMES_PER_LEVEL = 17, USUAL_XP = 30;       // how often a 5 star player with room above gets an upgrade (about one a season), and what the game gives for a normal game
  const STAR_RED = 0x261fd6;                 // the red of BETTER BOWL (blue, green, red)

  // A record the way the game saves it: hex, with a kind before every name and value. null if it is anything else.
  function readRecord(words) {
    try {
      if (words[0] === '{') return JSON.parse(words);
      const bytes = new Uint8Array((words.match(/../g) || []).map((two) => parseInt(two, 16))), view = new DataView(bytes.buffer), out = {};
      let at = 8;                                                   // after its version and how many there are
      const next = () => {
        const kind = view.getInt32(at, true);
        at += 4;
        if (kind === 0 || kind === 13) { at += 8; return view.getFloat64(at - 8, true); }
        if (kind === 7) { at += 4; return view.getInt32(at - 4, true); }
        if (kind === 10) { at += 8; return view.getInt32(at - 8, true); }
        if (kind !== 1) throw new Error('unknown');
        const long = view.getInt32(at, true);
        at += 4 + long;
        return String.fromCharCode(...bytes.subarray(at - long, at));
      };
      for (let n = view.getInt32(4, true); n > 0; n--) { const key = next(); out[key] = next(); }
      return out;
    } catch (e) { return null; }
  }

  function installSixStars(N, hooks, team, lists) {
    const mod = window.__brb, none = { limit: () => 10, stars: () => 0, grow() {} };
    const lost = ['set', 'potentialStars', 'spotted'].find((name) => !hooks[name]) || (!team.read || !team.stars ? 'player records' : '');
    if (!mod || lost) { console.warn('[brb] 6 stars not available: game function not found:', lost); return none; }
    const S = mod.sprites && mod.sprites();    // without it the red stars can't be drawn, so nobody shows more than 5
    const get = (map, key) => Number(window[team.read](map, key)) || 0;
    const canReach = (map) => on('badges') && !!lists[get(map, 'position')];
    const total = (map, before) => RATINGS.reduce((sum, key) => sum + get(map, before + key), 0);
    const idOf = (map) => ['randnum', 'position', 'skin'].map((key) => get(map, key)).join('|');   // his number for life, as for badges
    const spotter = mod.spotter;
    const raisedTo = (base) => base.map((n) => Math.min(TOP_RATING, n + LIMIT_UP));
    // What he needs for 5.5 and for 6 stars.
    const goalOf = (map) => {
      const base = spotter.base[idOf(map)], sum = (list) => list.reduce((a, b) => a + b, 0);
      if (!base) return [HALF_STAR, SIX_STARS];
      const six = sum(raisedTo(base));
      return [Math.max(Math.ceil((FIVE_FROM[get(map, 'position')] + six) / 2), sum(base) + 1), six];
    };
    const above = (map, sum) => { const [half, six] = goalOf(map); return sum >= six ? 12 : sum >= half ? 11 : 10; };
    // The game's own star counts, in half stars, going on to 11 and 12.
    const wrap = (name, before) => {
      const stars = window[name];
      window[name] = function (self, other, map) {
        const n = stars.apply(this, arguments);
        if (n < 10) return n;                                      // the game has no picture past 10
        return hooks.safe(() => {
          if (!S || !canReach(map)) return 10;
          const now = above(map, total(map, ''));
          return !before ? now : above(map, total(map, before)) === 12 ? 12 : now;       // potential is 5 or 6 stars, 5.5 only if he is that already
        }, 10);
      };
    };
    wrap(team.stars, '');
    wrap(hooks.potentialStars, 'max_');
    const reaches = (map) => !!lists[get(map, 'position')] && get(map, 'randnum') >= 0;      // numbered, or he'd share an id with every other new player. with BADGES on or off, so switching it off loses nothing
    const LIMITS = [...RATINGS, ...RATINGS.map((key) => `max_${key}`)];

    // Loading a career cuts every rating to 10, so put back what he had. If the game was saved without the mod in between,
    // the mod's own copy has it, and counts only for a rating that is still exactly 10.
    const tidy = hooks.tidyPlayer && window[hooks.tidyPlayer];
    const restore = (map, had) => {
      if (!reaches(map)) return;
      const kept = mod.extras()[idOf(map)] || {};
      LIMITS.forEach((key, i) => {
        const value = had[i] > 10 ? had[i] : get(map, key) === 10 && kept[key] > 10 ? kept[key] : 0;
        if (value) window[hooks.set](map, key, Math.min(TOP_RATING, value));
      });
    };
    if (!tidy) console.warn('[brb] loading not found: ratings above 10 may be lost on a refresh');
    else window[hooks.tidyPlayer] = function (self, other, map) {
      const had = hooks.safe(() => LIMITS.map((key) => get(map, key)), []);
      const result = tidy.apply(this, arguments);
      hooks.safe(() => restore(map, had));
      return result;
    };
    // On a slow page the career can be loaded before the mod is.
    try { hooks.team().forEach((map) => restore(map, [])); } catch (e) { /* no career yet */ }
    const keep = window[hooks.save];
    if (keep) window[hooks.save] = function () {
      hooks.safe(() => {
        if (mod.practice && mod.practice.active) return;
        lend();                                                   // the game saves on every change of staff, and right after loading
        mod.keepExtras(hooks.team().filter(reaches).map((map) => [idOf(map), Object.fromEntries(LIMITS.filter((key) => get(map, key) > 10).map((key) => [key, get(map, key)]))]));
      });
      return keep.apply(this, arguments);
    };

    // Past his prime. After 30 the game takes a point a year from some ratings, and cuts any above 10 to 10 as it does.
    // Points above 10 go first and one at a time: a 6 star player is 5.5 a year later, then 5, and from there the game's
    // own way. Badges follow the stars. The game spares quarterbacks and kickers until 35, so they only lose what it takes.
    const aging = hooks.aging && window[hooks.aging];
    if (!aging) console.warn('[brb] new season not found: ratings above 10 fade the quick way');
    else window[hooks.aging] = function () {
      const before = hooks.safe(() => hooks.team().filter(reaches).map((map) => [map, RATINGS.map((key) => get(map, key))]), []);
      const result = aging.apply(this, arguments);
      hooks.safe(() => {
        const still = hooks.team();
        for (const [map, had] of before) {
          const age = get(map, 'age');
          if (!still.includes(map) || age <= PRIME) continue;
          const spared = [1, 10].includes(get(map, 'position')) && age < 35;
          RATINGS.forEach((key, i) => {
            const now = get(map, key), value = had[i] > 10 && (now < had[i] || !spared) ? had[i] - 1 : now;
            if (value !== now) window[hooks.set](map, key, value);
            if (get(map, `max_${key}`) > 10) window[hooks.set](map, `max_${key}`, Math.max(10, value));     // no climbing back, unless there is a talent spotter
          });
        }
      });
      return result;
    };
    const me = {}, starsOf = (map) => window[team.stars](me, me, map), potentialOf = (map) => window[hooks.potentialStars](me, me, map);

    // His limits: never below a rating he already has.
    const limitTo = (map, limits) => RATINGS.forEach((key, i) => window[hooks.set](map, `max_${key}`, Math.max(limits[i], get(map, key))));
    // The mod used to raise every limit to 12 and forget the old ones. They are still in the copy of the career from before that.
    function oldLimits(id) {
      for (const name of Object.keys(localStorage)) {
        if (!name.startsWith('brb.backup.')) continue;
        for (const [, words] of localStorage.getItem(name).matchAll(/^roster_\d+\s*=\s*"?([^"\r\n]+)/gm)) {
          const his = readRecord(words);
          if (!his || ['randnum', 'position', 'skin'].map((key) => Number(his[key]) || 0).join('|') !== id) continue;
          const limits = RATINGS.map((key) => Number(his[`max_${key}`]));
          if (limits.every((n) => Number.isInteger(n) && n >= 1 && n <= 10) && limits.reduce((a, b) => a + b, 0) >= FIVE_FROM[his.position]) return limits;
        }
      }
      return null;
    }
    // While a talent spotter coaches the offense, 5 star potential is 6. It is lent: when he goes so does the room above,
    // but a rating keeps what it has, and a player who made it to 6 stars stays there. The game's own half star for
    // players below 5 comes first, and whoever got that from this coach needs another one to go past 5.
    const SPOTTER = 2;
    const coachId = (coach) => ['fname', 'lname', 'randnum'].map((key) => window[team.read](coach, key)).join('|');
    const DEFENSE_COACH = 101;
    function spottersOnStaff() {
      const list = hooks.game()[N.stafflist], out = [];
      for (let i = 0; i < 6; i++) {
        let coach;
        try { coach = window[hooks.at](list, i); } catch (e) { break; }
        if (!(coach >= 0)) break;
        if (get(coach, 'trait') === SPOTTER) out.push(coach);
      }
      return out;
    }
    // The game only has a talent spotter raise potential on the day he is hired. Here whoever joins later gets the same half
    // star, once: the game does it, with only the new players on its roster. met: who each coach has seen.
    const teach = window[hooks.spotted], canTeach = !!(hooks.newList && hooks.addRow);
    if (!canTeach) console.warn('[brb] talent spotter: new players keep their potential');
    function newTo(coach) {
      const id = coachId(coach), men = hooks.team();
      if (!spotter.met[id]) {                                      // from before the mod kept this: only those he is known to have raised, or everyone
        const known = spotter.raised[id];
        spotter.met[id] = men.filter((map) => !known || !reaches(map) || potentialOf(map) >= 10 || known.includes(idOf(map))).map(idOf);
      }
      return men.filter((map) => !spotter.met[id].includes(idOf(map)));
    }
    function meet(coach) {
      const men = newTo(coach), id = coachId(coach), game = hooks.game();
      if (!men.length) return false;
      const below = men.filter((map) => reaches(map) && potentialOf(map) < 10), had = below.map(potentialOf), all = game[N.roster], list = window[hooks.newList]();
      for (const map of men) window[hooks.addRow](list, map);
      game[N.roster] = list;
      try { teach(game, game, coach); } finally { game[N.roster] = all; }
      spotter.met[id].push(...men.map(idOf));
      spotter.raised[id] = [...(spotter.raised[id] || []), ...below.filter((map, i) => potentialOf(map) > had[i]).map(idOf)];
      return true;
    }
    // His id has a number in it that the game only gives him on his first play. Give it now, so he is not taken for someone new then.
    const number = () => { for (const map of hooks.team()) if (!(Number(window[team.read](map, 'randnum')) >= 0)) window[hooks.set](map, 'randnum', Math.floor(Math.random() * 1000)); };
    const inMatch = () => !!mod.roomName && mod.roomName() === 'rm_match';
    const working = () => on('badges') && !(mod.practice && mod.practice.active) && !inMatch() && hooks.game()[N.stafflist] >= 0;
    function lend() {
      if (!on('badges') || (mod.practice && mod.practice.active) || !(hooks.game()[N.stafflist] >= 0)) return;
      const staff = spottersOnStaff(), coach = staff.find((one) => get(one, 'position') !== DEFENSE_COACH) || null;
      let changed = false;
      if (staff.length && !inMatch()) number();
      if (canTeach && !inMatch()) for (const one of staff) {
        const first = !spotter.met[coachId(one)];
        if (meet(one) || first) mod.keepSpotter();                  // at once: a second half star is worse than none
      }
      const done = coach ? spotter.raised[coachId(coach)] || [] : [];
      for (const map of hooks.team()) {
        if (!canReach(map) || !reaches(map)) continue;
        const id = idOf(map), potential = potentialOf(map);
        if (spotter.lent[id] === true && !spotter.base[id]) {       // from when every limit went to 12
          const limits = starsOf(map) < 12 && oldLimits(id);
          if (limits) { spotter.base[id] = limits; limitTo(map, raisedTo(limits)); } else spotter.lent[id] = 'kept';
          changed = true;
        }
        const limits = RATINGS.map((key) => get(map, `max_${key}`)), base = spotter.base[id] || limits.map((n) => Math.min(10, n));
        if (coach && potential >= 10 && spotter.lent[id] !== 'kept' && !done.includes(id) && (spotter.base[id] || starsOf(map) < 12) && raisedTo(base).some((n, i) => limits[i] < n)) {
          if (!mod.backUp(true)) return;
          spotter.base[id] = base;
          limitTo(map, raisedTo(base));
          spotter.lent[id] = changed = true;
        } else if (spotter.lent[id] && starsOf(map) >= 12) {            // he earned it
          delete spotter.lent[id];
          changed = true;
        } else if (spotter.lent[id] && !coach) {
          limitTo(map, base);
          delete spotter.lent[id];
          changed = true;
        }
        // Limits above 10 are only for 6 star potential. Others can have them from a team file or the cheats.
        if (S && potentialOf(map) < 12 && RATINGS.some((key) => get(map, `max_${key}`) > Math.max(10, get(map, key)))) {
          if (!mod.backUp(true)) return;
          limitTo(map, RATINGS.map((key) => Math.min(10, get(map, `max_${key}`))));
        }
      }
      if (changed) mod.keepSpotter();
    }
    // Not every way to get a player saves the career. The game asks who sits whenever the roster opens, so look then too.
    const tag = hooks.tagBackups && window[hooks.tagBackups];
    if (tag) window[hooks.tagBackups] = function () {
      const result = tag.apply(this, arguments);
      hooks.safe(() => {
        if (!canTeach || !keep || !working() || !spottersOnStaff().some((coach) => newTo(coach).length)) return;
        const game = hooks.game();
        window[hooks.save](game, game);                            // which has them meet first
      });
      return result;
    };
    window[hooks.spotted] = function (self, other, coach) {
      hooks.safe(number);
      const below = hooks.safe(() => (get(coach, 'position') !== DEFENSE_COACH ? hooks.team().filter((map) => reaches(map) && potentialOf(map) < 10).map(idOf) : []), []);
      const result = teach.apply(this, arguments);
      hooks.safe(() => {
        spotter.met[coachId(coach)] = hooks.team().map(idOf);
        mod.keepSpotter();
        if (below.length) { spotter.raised[coachId(coach)] = below; mod.keepSpotter(); }
        lend();
      });
      return result;
    };
    // At 5 stars the game's levels take years each. With room above, a good game is worth more.
    function grow(map, gained) {
      if (!canReach(map) || starsOf(map) < 10 || potentialOf(map) <= 10 || !RATINGS.some((key) => get(map, key) < get(map, `max_${key}`))) return;
      const need = get(map, 'xp_level') * 100 / GAMES_PER_LEVEL, own = gained / (hooks.xpTimes || 1), { set = window[hooks.set] } = hooks.plain || {};
      set(map, 'xp_gain', Math.round(get(map, 'xp_gain') - gained + need * clamp(own / USUAL_XP, 0.5, 1.5)));
    }

    // On his page, how far each rating is and how far it can go, over the end of its bar. Past 10 is yellow.
    const write = hooks.text && window[hooks.text], colour = hooks.setColour && window[hooks.setColour];
    if (!write || !colour || !hooks.measures) console.warn('[brb] rating bars not found: they show no numbers');
    else window[hooks.text] = function (self, other, x, y) {
      const result = write.apply(this, arguments);
      const map = self && self[N.potential] > 0 && x === self.x && y === self.y - 8 ? hooks.safe(() => { const his = hooks.game()[N.player_profile]; return canReach(his) && hooks.team().includes(his) ? his : 0; }, 0) : 0;
      if (map) hooks.safe(() => {
        const width = (words) => Math.max(0, ...hooks.measures.map((k) => Number(window[k](null, null, words)) || 0));
        const top = String(Math.round(self[N.potential] / 10)), now = `${Math.round(self[N.percent] / 10)}/`, right = self.x + self[N.sprite_width] - 19 - width(top);      // the game's (i) is at the end
        write.call(this, self, other, right - width(now), y, now);
        if (Number(top) > 10) colour(0x3ce6ff);
        try { write.call(this, self, other, right, y, top); } finally { colour(0xffffff); }
      });
      return result;
    };

    // The stars past 5 are red, wherever the game shows a rating, and so is the part of a rating past 10 on his page.
    if (S) {
      const draw = window[S.draw], kinds = new Map(), bars = [];
      const isStars = (sprite) => {                 // the pictures of 0 to 5 stars
        if (!kinds.has(sprite)) { const [w, h] = S.size(sprite); kinds.set(sprite, S.count(sprite) === 11 && w >= 36 && w <= 44 && h <= 11); }
        return kinds.get(sprite);
      };
      window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
        while (bars.length) {                       // the bar itself is drawn by now, so this goes on top
          const b = bars.pop();
          hooks.safe(() => S.fill(b.self, b.x, b.y, b.w, b.h, STAR_RED, 1));
        }
        if (self && self[N.potential] > 100 && self[N.percent] > 100 && frame === 1) {
          const wide = self[N.sprite_width] - 5, part = (self[N.percent] - 100) / 20 / 3;      // 12 fills the last third
          bars.push({ self, x: self.x + 2 + wide * (1 - part), y: self.y + 2, w: wide * part + 1, h: self[N.sprite_height] - 4 });
        }
        if (!(frame > 10) || !isStars(sprite)) return draw.apply(this, arguments);
        if ((frame !== 11 && frame !== 12) || !on('badges')) return draw.call(this, self, sprite, 10, x, y, sx, sy, angle, colour, alpha);
        const five = S.pixels(sprite, 10), one = S.pixels(sprite, frame - 10);
        if (!five.w || !one.w) return draw.call(this, self, sprite, 10, x, y, sx, sy, angle, colour, alpha);
        const step = five.w / 5, left = x - step / 2 * sx;
        draw.call(this, self, sprite, 10, left, y, sx, sy, angle, colour, alpha);
        return draw.call(this, self, sprite, frame - 10, left + (five.x + Math.round(step * 5) - one.x) * sx, y, sx, sy, angle, STAR_RED, alpha);
      };
    }
    // His own limits, without what a talent spotter lent him.
    const ownLimit = (map, key) => { const id = idOf(map), base = spotter.lent[id] === true && spotter.base[id]; return base ? Math.max(base[RATINGS.indexOf(key)], get(map, key)) : get(map, `max_${key}`); };
    return { ownLimit, limit: (map) => (canReach(map) ? TOP_RATING : 10), stars: starsOf, potential: potentialOf, grow };
  }

  // BADGES, for your own offense and kicker: one at 5 stars, a second at 6 (31-six-stars.js). The picks are kept in the mod's
  // own storage (src/menu/74-badges.js). Filling an open spot is free, taking a badge off costs credits.
  // Every badge is good at one thing, so there is no single right pick.
  const BADGES = {                      // by position: id, name, what it says
    1: [['run', 'ON THE RUN', 'FULL POWER THROWS WHILE MOVING. RUNS 15% FASTER'], ['dime', 'DIME', 'SHOWS WHERE THE BALL LANDS. WEATHER NEVER MOVES IT'], ['escape', 'ESCAPE ARTIST', 'ESCAPES 1 IN 3 SACKS']],
    2: [['truck', 'TRUCK', 'RUNS OVER A TACKLER ON HALF OF HIS PLAYS, BUT SLOWS DOWN FOR A SECOND'], ['burst', 'BURST', '25% FASTER ON HANDOFFS FOR THE FIRST 10 YARDS'], ['grip', 'BALL SECURITY', 'NEVER FUMBLES OR DROPS A PASS']],
    3: [['deep', 'DEEP THREAT', 'FASTER THE DEEPER HE RUNS, UNTIL THE CATCH. BEST WITH 7+ SPEED'], ['wreck', 'WRECKING BALL', 'KNOCKS DOWN 1 DEFENDER ON HIS ROUTE, IN THE FIRST 10 YARDS'], ['truck', 'TRUCK', 'RUNS OVER A TACKLER ON HALF OF HIS PLAYS, BUT SLOWS DOWN FOR A SECOND']],
    4: [['onehand', 'ONE HAND', 'CATCHES BALLS JUST OUT OF REACH, BUT USUALLY FALLS'], ['deep', 'DEEP THREAT', 'FASTER THE DEEPER HE RUNS, UNTIL THE CATCH. BEST WITH 7+ SPEED'], ['moss', 'MOSS', 'WINS MORE JUMP BALLS AND STOPS SOME INTERCEPTIONS']],
    5: [['wall', 'BRICK WALL', 'HOLDS PASS RUSHERS MUCH LONGER'], ['grader', 'ROAD GRADER', 'ON RUNS: 50% STRONGER, 20% FASTER'], ['pancake', 'PANCAKE', 'FLATTENS HIS MAN ON 1 IN 4 RUNS']],
    10: [['bigleg', 'BIG LEG', 'KICKS 10 YARDS FARTHER. FIELD GOALS FROM 15 YARDS FARTHER BACK'], ['onside', 'ONSIDE KING', 'WINS ABOUT HALF OF ONSIDE KICKS'], ['ice', 'ICE', 'WIND NEVER MOVES HIS KICKS']],
  };
  const ESCAPES = 0.33, PANCAKES = 0.25, ONSIDE = 30;   // onside: points added to the chance out of 100
  const WRECKS = 1, WRECK_FROM = 20, WRECK_TO = 200, WRECK_REACH = 28;   // hits a play, from and to how many px past the line, and how close is a hit
  const BURST = 1.25, BURST_FOR = 200;    // speed, and px past the line
  const SHED_TIME = 700, TRUCK_TIME = 450;   // ms nobody else can bring him down
  const TRUCK_SLOWS = 0.2, TRUCK_BACK = 0.65 / 60, TRUCK_TIRES = 8;   // what running a man over costs him: speed, which comes back bit by bit in about a second, and points of stamina
  const SECOND_WIND = 0.01, SECOND_WIND_LEG = 0.005;   // per point above 10 and quarter played. 12 stamina in the 4th: 6% faster, a kicker's leg 3%
  const DEEP_YARD = 0.01, DEEP_YARD_TE = 0.015, DEEP_MOST = 0.15;     // DEEP THREAT: faster by this for each yard past the line, and at most
  const DEEP_EDGE = 1.05, DEEP_EDGE_LEGEND = 1.08, DEEP_EDGE_FROM = 300;   // 15 yards deep: at least this much of their fastest man's speed
  const DEEP_FROM = 200;                // px past the line. Before that a pass to him is a short one: no sign, and he doesn't settle under it
  const DEEP_SLOWER = 0.015;            // less of it for each point of speed below 10, like the game's own ratings
  const DEEP_SETTLE = 25, DEEP_BRAKE = 0.7;       // px before the spot a deep ball comes down where he slows, and how fast
  const DEEP_AFTER = 1;                // his top speed once the ball is up, next to when it was thrown: any faster and he outruns every pass
  const ONE_HAND_REACH = 1.5;
  const ONE_HAND_FALLS = 0.75;              // how many of those catches take him to the ground, where the play ends
  const FIVE_STARS = 10;                 // in half stars
  const NOBODY = -4;
  const CHANGE_COST = 25;                // coaching credits to take a badge off

  const BADGE_NAME = {};
  for (const all of Object.values(BADGES)) for (const [id, name] of all) BADGE_NAME[id] = name;

  function installBadges(N, inst, hooks, team) {
    const mod = window.__brb, practice = mod && mod.practice;
    const six = installSixStars(N, hooks, team, BADGES);
    const field = (map, key) => window[team.read](map, key);
    // The game gives each player a number for life. His name is no good for this: you can change it.
    const idOf = (map) => ['randnum', 'position', 'skin'].map((key) => field(map, key)).join('|');
    const slotsOf = (map) => { const n = six.stars(map); return n >= 12 ? 2 : n >= FIVE_STARS ? 1 : 0; };
    const careerNow = () => (mod.careerNow && mod.careerNow()) || '';
    let career = '', careerAt = -1000;                           // asked for every card in every frame, so the answer is kept for a moment
    const careerSoon = () => {
      const now = performance.now();
      if (now - careerAt >= 250) { careerAt = now; career = careerNow(); }
      return career;
    };
    // This career's picks. The first time they come from the old list, and only for who has 5 stars by then: a pick waiting
    // for anyone below that may be someone else's.
    const bookOf = (which) => {
      if (!mod.badgeBook) return {};
      let book = mod.badgeBook(which);
      if (!book) {
        const old = mod.oldBadges(), team = hooks.team().filter((map) => Number(field(map, 'randnum')) >= 0 && old[idOf(map)] && slotsOf(map));
        book = Object.fromEntries(team.map((map) => [idOf(map), old[idOf(map)]]));
        if (which) mod.keepBadgeBook(which, book);
      }
      return book;
    };
    const saved = (map) => bookOf(careerSoon())[idOf(map)] || null;
    const keepPicks = (which, map, badges) => mod.keepBadgeBook(which, { ...bookOf(which), [idOf(map)]: { badges } });
    // Below 5 stars nobody has a badge, so nothing is kept for him either. Back at 5 he picks again. Without this, a new player
    // with the number of one who left would get that man's badge the moment he reaches 5 stars.
    const saveCareer = window[hooks.save];
    if (saveCareer) window[hooks.save] = function () {
      hooks.safe(() => {
        const which = careerNow();
        if (!which || (practice && practice.active)) return;
        const book = bookOf(which), gone = hooks.team().filter((map) => book[idOf(map)] && !slotsOf(map)).map(idOf);
        if (gone.length) mod.keepBadgeBook(which, Object.fromEntries(Object.entries(book).filter(([id]) => !gone.includes(id))));
      });
      return saveCareer.apply(this, arguments);
    };
    const listOf = (map) => BADGES[field(map, 'position')];
    const picksOf = (map) => { const s = saved(map), list = listOf(map); return s && list ? s.badges.filter((id) => list.some(([b]) => b === id)).slice(0, slotsOf(map)) : []; };
    const has = (p, badge) => !!p.brbBadges && p.brbBadges.includes(badge);
    // A sign over a player. 'ours': a badge that just helped, once per play each. 'them': what went wrong.
    const say = (words, side, p, badge) => { if (mod.pop) mod.pop(words, side, () => ({ x: p.x, y: p.y }), badge); };
    const helped = (p, badge) => {
      if (!p.brbPlay || p.brbPlay[`said ${badge}`]) return;
      p.brbPlay[`said ${badge}`] = true;
      say(BADGE_NAME[badge], 'ours', p, badge);
    };
    let safeUntil = 0, kicker = null, thrower = null, driving = false;

    // On the player cards: his badges, beside his head, above the awards and rings.
    const S = mod.sprites && mod.sprites();
    if (S && mod.badgeArt) {
      const draw = window[S.draw];
      const ICON = 0.75, CORNERS = [[4.5, 12], [47.5, 12]];      // size of one pixel, and places on the 64 by 80 card
      window[S.draw] = function (self, sprite, frame, x, y) {
        const result = draw.apply(this, arguments);
        // The stars are the last thing on a card, so by then the picture is there.
        if (self && self[N.pmap] > 0 && frame >= 10 && on('badges') && self[N.sprite_width] === 64 && self[N.sprite_height] === 80 && x > self.x && y > self.y + 40) {
          hooks.safe(() => picksOf(self[N.pmap]).forEach((id, i) => {
            const [left, top] = CORNERS[i];
            icon(self, id, self.x + left, self.y + top);
          }));
        }
        return result;
      };
      const icon = (self, id, x, y) => { for (const [px, py, n, colour] of mod.badgeArt(id)) S.fill(self, x + px * ICON, y + py * ICON, n * ICON, ICON, colour, 1); };
      const write = hooks.text && window[hooks.text];
      const width = (words) => Math.max(0, ...(hooks.measures || []).map((k) => Number(window[k](null, null, words)) || 0));
      // A rookie's label sits where his first badge goes. So with a badge it is held back, and drawn next to his name.
      const plain = hooks.drawIcon && window[hooks.drawIcon], ICON_WIDE = 11, ROOM = 60;   // px: the label, and the inside of a card
      let rookie = null;
      if (!plain || !write || !hooks.measures) console.warn('[brb] rookie label not found: it stays under the badge');
      else {
        window[hooks.drawIcon] = function (self, sprite, frame, x, y) {
          const held = sprite === hooks.rookieIcon && self && self[N.pmap] > 0 && self[N.sprite_width] === 64 && self[N.sprite_height] === 80 && on('badges')
            && hooks.safe(() => picksOf(self[N.pmap]).length > 0, false);
          if (held) { rookie = self; return undefined; }
          return plain.apply(this, arguments);
        };
        window[hooks.text] = function (self, other, x, y, words) {
          if (rookie !== self || !self || y < self.y + 40) return write.apply(this, arguments);
          rookie = null;
          const wide = hooks.safe(() => width(words), ROOM), beside = wide + 2 + ICON_WIDE <= ROOM;
          const left = beside ? Math.round(x - ICON_WIDE / 2) - 2 : x;
          const result = write.call(this, self, other, left, y, words);
          if (beside) plain(self, hooks.rookieIcon, 0, Math.round(left + wide / 2) + 2 + 5, y);
          else plain(self, hooks.rookieIcon, 0, self.x + 10, y - 15);                  // a long name: right above where it starts
          return result;
        };
      }
      // In a match, next to the name of the man with the ball, in the corner of the screen.
      const named = hooks.text && window[hooks.text];
      if (!write || !hooks.measures) console.warn('[brb] ball carrier name not found: his badges only show on his card');
      else window[hooks.text] = function (self, other, x, y, words) {
        const result = named.apply(this, arguments);
        if (typeof words === 'string' && words.endsWith(']') && on('badges')) hooks.safe(() => {
          const ball = hooks.ball(), man = ball && ball[N.holder] > 0 && inst(ball[N.holder]);
          if (man && man.brbBadges && man[N.pos_name] === words) man.brbBadges.forEach((id, i) => icon(self, id, x + width(words) + 6 + i * 16, y - 7));
        });
        return result;
      };
    }

    // Before the snap: small, under the initials of whoever can get the ball, so you see who to look for.
    const initials = S && mod.badgeArt && hooks.initials && window[hooks.initials], BESIDE = 30, SMALL = 16;     // px behind him, like the game's initials, and how wide one is
    if (!initials) console.warn('[brb] initials not found: no badges before the snap');
    else window[hooks.initials] = function (self, other, x, y, words) {
      const result = initials.apply(this, arguments);
      if (self && self.brbBadges && words && words === self[N.pos_name3] && [POS_RB, POS_TE, 4].includes(Number(self[N.position])) && on('badges')) hooks.safe(() => {
        if (hooks.ball()[N.state] !== 0 || (mod.replaying && mod.replaying())) return;
        const list = self.brbBadges, left = Math.round(self.x - BESIDE * hooks.match()[N.drivedir] - (list.length * (SMALL + 2) - 2) / 2), top = Math.round(self.y) - 5;
        list.forEach((id, i) => { for (const [px, py, n, colour] of mod.badgeArt(id)) S.fill(self, left + i * (SMALL + 2) + px, top + py, n, 1, colour, 1); });
      });
      return result;
    };

    // Ratings above 10 count, and a kicker's onside badge in the part of the game that rolls for them.
    // The game adds little per point (2 points of speed are 3%), so on the field each point above 10 counts double.
    let settingUp = false;
    const extra = (value) => (value > 10 ? 10 + (value - 10) * 2 : value);
    const rating = hooks.rating && window[hooks.rating];
    if (rating) window[hooks.rating] = function (self, other, map, name) {
      let value = rating.apply(this, arguments);
      if (on('badges') && value >= 10 && RATINGS.includes(name)) value = hooks.safe(() => Math.min(Math.max(value, Number(field(map, name)) || 0), six.limit(map)), value);
      if (settingUp && name !== 'stamina' && RATINGS.includes(name)) value = extra(value);
      return driving && name === 'skill' && hooks.safe(() => Number(field(map, 'position')) === 10 && picksOf(map).includes('onside'), false) ? value + ONSIDE : value;
    };
    const drive = hooks.drive && window[hooks.drive];
    if (drive) window[hooks.drive] = function () {
      driving = on('badges') && !practice.active;
      try { return drive.apply(this, arguments); } finally { driving = false; }
    };
    const setUp = hooks.setUpPlayer && window[hooks.setUpPlayer];
    if (setUp) window[hooks.setUpPlayer] = function (p) {
      p.brbBadges = null;
      p.brbPlay = {};
      if (kicker === p) kicker = null;
      let result;
      settingUp = on('badges');
      try { result = setUp.apply(this, arguments); } finally { settingUp = false; }
      hooks.safe(() => { if (on('badges') && hooks.mine(p)) { armOf(p); lateGame(p); equip(p); } });
      return result;
    };
    // The game works out a passer's arm and a kicker's leg with a limit of 10. The same sums without it: he tires with every attempt.
    function armOf(p) {
      const map = p[N.pmap], strength = Math.min(Number(field(map, 'strength')) || 0, six.limit(map));
      if (!(strength > 10)) return;
      const stamina = Number(field(map, 'stamina')) || 0, tries = Number(field(map, 'stat_attempts')) || 0;
      const left = (full, cost) => extra(strength) - Math.max(0, full - stamina) * cost * tries;
      p[N.my_throw_power] = Math.max(p[N.my_throw_power], 0.08 + 0.004 * left(10, 0.05));
      p[N.my_kick_power] = Math.max(p[N.my_kick_power], 0.065 + 0.001235 * left(11, 0.2));
    }
    // STAMINA above 10: stronger every quarter after the first. Speed does nothing for a kicker, so his points above 10 count here too.
    function lateGame(p) {
      if (practice.active) return;
      const map = p[N.pmap], quarters = clamp(Number(hooks.match()[N.quarter]) || 1, 1, 5) - 1;
      const above = (key) => Math.max(0, Math.min(Number(field(map, key)) || 0, six.limit(map)) - 10);
      if (Number(field(map, 'position')) === 10) p[N.my_kick_power] *= 1 + SECOND_WIND_LEG * quarters * (above('stamina') + above('speed'));
      else {
        const more = SECOND_WIND * quarters * above('stamina');
        p[N.my_accel] *= 1 + more;
        p[N.strength] *= 1 + more;
      }
    }
    function equip(p) {
      const map = p[N.pmap], picks = picksOf(map), job = Number(p[N.position]);
      if (job === POS_QB) thrower = p;
      if (Number(field(map, 'position')) === 10) kicker = p;
      if (!picks.length) return;
      p.brbBadges = picks;
      p.brbPlay.te = Number(field(map, 'position')) === POS_TE;     // his own position, wherever he plays: a badge stays the way it was
      if (has(p, 'run')) p[N.my_accel] *= 1.15;
      if (has(p, 'wall')) p[N.my_tackle_limit] *= 2.2;
      if (has(p, 'grader')) { p[N.my_accel] *= 1.2; p[N.strength] *= 1.5; }
      if (has(p, 'bigleg')) p[N.my_kick_power] *= 1.09;
    }

    // Badges that keep a man on his feet: the tackler hits the ground instead. And the one who never fumbles.
    const setAnim = hooks.setAnim && window[hooks.setAnim];
    // To this part of his full speed.
    const slow = (man, to) => {
      const play = man.brbPlay, by = to / (play.slowed || 1);
      play.slowed = to;
      man[N.my_accel] *= by;
      if (play.burst) play.burst *= by;                             // what BURST gives back when it ends
    };
    // He runs over the first man who would bring him down, never a second one, on one of every two plays he is tackled on. In
    // pairs and not a coin toss each time, so it never stays away for long.
    let trucks = [];
    const canTruck = ({ brbPlay: play }) => {
      if (play.tested) return false;
      play.tested = true;
      if (!trucks.length) trucks = Math.random() < 0.5 ? [true, false] : [false, true];
      return trucks.pop();
    };
    const runOver = (man) => {
      slow(man, TRUCK_SLOWS);
      man[N.stamina] -= TRUCK_TIRES;
    };
    if (setAnim) window[hooks.setAnim] = function (self, other, anim) {
      if (anim !== 4 || !self || !self.brbBadges) return setAnim.apply(this, arguments);
      const ball = hooks.safe(() => hooks.ball(), null);
      // Hit while the ball is being handed to him counts too: the play would be over the moment he has it.
      const taking = ball && ball[N.state] === BALL_HANDOFF && Number(self[N.position]) === POS_RB;
      if (!ball || (ball[N.holder] !== self.id && !taking)) return setAnim.apply(this, arguments);
      const slips = hooks.safe(() => {
        if (performance.now() < safeUntil) return 'safe';
        const sacked = ball[N.state] <= BALL_WITH_QB, badge = sacked ? 'escape' : 'truck';
        if (!has(self, badge) || (sacked ? Math.random() >= ESCAPES : !canTruck(self))) return false;
        if (!sacked) runOver(self);                                  // only a tackle that would have brought him down: he still breaks his own
        self.brbPlay[`said ${badge}`] = false;                       // every sack he shakes off counts
        helped(self, badge);
        safeUntil = performance.now() + (sacked ? SHED_TIME : TRUCK_TIME);
        return true;
      }, false);
      if (!slips) {
        if (!has(self, 'grip') || ball[N.is_dead]) return setAnim.apply(this, arguments);
        ball[N.is_dead] = true;                                       // the game only rolls for a fumble while the ball is live
        try { return setAnim.apply(this, arguments); } finally { ball[N.is_dead] = false; }
      }
      self[N.tackling] = NOBODY;
      self[N.tacklecount] = 0;
      if (self[N.anim] === ANIM_ENGAGED) setAnim(self, self, 0);
      const loose = other && other !== self && other[N.offense] === false ? other : null;
      if (loose) loose[N.tackling] = NOBODY;
      const hit = slips === 'safe' && ball[N.state] > BALL_WITH_QB ? null : loose;       // the next man in after a TRUCK only misses
      if (hit) setAnim(hit, self, 4);
      hooks.safe(() => {
        if (ball[N.state] <= BALL_WITH_QB) { if (slips !== 'safe' && mod.spin) mod.spin(self); }
        else if (hit && mod.runOver) mod.runOver(self, hit, true);
      });
      return undefined;
    };

    hooks.after(hooks.fly, (ball, args) => {                       // the kick is off
      if (args[2] || !kicker || !kicker.brbBadges || kicker.brbPlay.kicked) return;
      const match = hooks.match();
      if (!match || !match[N.kicking] || hooks.ball()[N.state] !== BALL_IN_AIR) return;
      kicker.brbPlay.kicked = true;
      const sky = on('weather') && hooks.weather();
      if (has(kicker, 'ice') && sky && sky[N.wind] > 0) helped(kicker, 'ice');
      if (has(kicker, 'bigleg')) helped(kicker, 'bigleg');
    });

    // After each game: 5 star players with room above learn faster.
    const gameOver = hooks.gameOver && window[hooks.gameOver];
    if (gameOver) window[hooks.gameOver] = function () {
      const count = on('badges') && !practice.active;
      const before = count ? hooks.safe(() => hooks.team().map((map) => [map, Number(field(map, 'season_games')) || 0, Number(field(map, 'xp_gain')) || 0]), []) : [];
      const result = gameOver.apply(this, arguments);
      hooks.safe(() => { for (const [map, games, xp] of before) if (Number(field(map, 'season_games')) > games) six.grow(map, Number(field(map, 'xp_gain')) - xp); });
      return result;
    };

    const canCharge = typeof N.coach_credit === 'string' && !!hooks.save;
    if (!canCharge) console.warn('[brb] coaching credits not found: changing badges is free');
    // For the badge screen: the player whose profile is open, or null.
    mod.badges = {
      saved: (map) => ((saved(map) || {}).badges || []).slice(),
      keep: keepPicks,
      profile() {
        try {
          const map = hooks.game()[N.player_profile];
          if (!on('badges') || !(map >= 0) || !hooks.team().includes(map)) return null;
          const list = listOf(map);
          return list ? { name: `${field(map, 'fname')} ${field(map, 'lname')}`.toUpperCase(), list, picked: picksOf(map), slots: slotsOf(map), cost: canCharge ? CHANGE_COST : 0, credits: Math.floor(Number(hooks.game()[N.coach_credit]) || 0), id: map, upgrading: Number(field(map, 'xp_gain')) > 0 || Number(field(map, 'skill_points')) > 0 } : null;
        } catch (e) { return null; }
      },
      // Puts a badge on an open spot, which is free, or takes one off, which costs credits. With no room left one has to come off first.
      pick(id) {
        const now = this.profile();
        if (!now || !now.slots || !now.list.some(([b]) => b === id)) return false;
        const off = now.picked.includes(id);
        if (!off && now.picked.length >= now.slots) return false;
        const badges = off ? now.picked.filter((b) => b !== id) : [...now.picked, id];
        const game = hooks.game(), map = game[N.player_profile];
        const cost = off ? now.cost : 0;
        if (now.credits < cost) return false;
        // The game can be late with a player's number. Without one he would share his badges with anyone who looks like him.
        if (hooks.set && !(Number(field(map, 'randnum')) >= 0)) window[hooks.set](map, 'randnum', Math.floor(Math.random() * 1000));
        keepPicks(careerNow(), map, badges);
        if (cost) {
          game[N.coach_credit] = now.credits - cost;
          window[hooks.save](game, game);
        }
        return true;
      },
    };
    // Where the pass being aimed comes down, for the red circle of DIME. null when there is nothing to show.
    const landing = N.bounce_x && hooks.arc;
    // The line of dots he aims with stops part of the way, and a long throw goes far past it. With DIME it goes all the way.
    if ([N.plot_len, N.gap, N.zvel_limit].every((name) => typeof name === 'string')) hooks.after(hooks.fly, (arc, args) => {
      if (args[2] && thrower && has(thrower, 'dime')) { arc[N.plot_len] = 50; arc[N.gap] = 3; arc[N.zvel_limit] = -99; }
    });
    else console.warn('[brb] aiming dots not found: they stay short with DIME');
    mod.dime = () => {
      try {
        const ball = hooks.ball();
        if (!landing || !thrower || !has(thrower, 'dime') || ball[N.state] !== BALL_WITH_QB || !(ball[N.dragdist] >= 20)) return null;
        const arc = inst(hooks.arc);
        return arc[N.draw_arc] && arc[N.bounce_x] ? { x: arc[N.bounce_x], y: arc[N.bounce_y] } : null;
      } catch (e) { return null; }
    };
    // He is stretched out for it, so he mostly lands on the ground with it. This is the game's own diving catch: it can't be
    // fumbled, and the play is over once he is down. The game speeds a dive up, but he only falls the way he was going.
    const fallsWithIt = (p) => {
      if (p[N.anim] === DIVING) return true;
      if (!hooks.setAnim || !(CAN_MOVE.includes(p[N.anim]) || p[N.anim] === LEAP) || Math.random() >= ONE_HAND_FALLS) return false;
      const vx = p[N.hspeed], vy = p[N.vspeed];
      window[hooks.setAnim](p, p, DIVING);
      p[N.hspeed] = vx;
      p[N.vspeed] = vy;
      return true;
    };
    return {
      has,
      say,
      helped,
      six,
      farLeg: () => on('badges') && hooks.team().some((map) => Number(field(map, 'position')) === 10 && picksOf(map).includes('bigleg')),      // may he try longer field goals?
      reach: (p) => (has(p, 'onehand') ? ONE_HAND_REACH : 1),                             // times the normal distance
      // He has it. stretch: only a badge got him there. save: the badge that beat the defender.
      caught(p, stretch, save) {
        if (!p.brbBadges) return;
        if (save) helped(p, save);
        if (stretch) helped(p, 'onehand');
        if (p.brbPlay.deep) {
          if (p.brbPlay.far) helped(p, 'deep');
          p[N.my_accel] = p.brbPlay.normal;                  // only until he has the ball
        }
        p.brbPlay.caught = true;
        const falls = stretch && fallsWithIt(p);
        if (stretch && mod.oneHand) mod.oneHand(p, falls);
        else if (save === 'moss' && mod.moss) mod.moss(p);
      },
      icy: () => !!kicker && has(kicker, 'ice'),
      steady: () => !!thrower && has(thrower, 'dime'),                         // wind leaves his passes alone
      // Every tick, for each player on offense.
      tick(p, depth, runner, depthOf, fastestOf, onLegend) {
        if (!p.brbBadges) return;
        const play = p.brbPlay;
        if (play.slowed < 1) slow(p, Math.min(1, play.slowed + TRUCK_BACK));
        // Past the line, while the quarterback still has the ball: hitting a man once it is in the air would be a foul.
        if (has(p, 'wreck') && (play.wrecked || 0) < WRECKS && !runner && !p[N.te_blocking] && depth < -WRECK_FROM && depth > -WRECK_TO && p[N.nearest_opp] > 0 && hooks.ball()[N.state] === BALL_WITH_QB) {
          const man = inst(p[N.nearest_opp]);
          if (man && [7, 8, 9].includes(Number(man[N.position])) && CAN_MOVE.includes(man[N.anim]) && Math.hypot(man.x - p.x, man.y - p.y) < WRECK_REACH) {
            play.wrecked = (play.wrecked || 0) + 1;
            man[N.tackling] = NOBODY;
            window[hooks.setAnim](man, p, 4);
            if (mod.runOver) mod.runOver(p, man);
            play['said wreck'] = false;                        // a sign for each of them
            helped(p, 'wreck');
          }
        }
        if (play.far && !play.caught && hooks.ball()[N.state] <= BALL_IN_AIR && CAN_MOVE.includes(p[N.anim]) && mod.blaze) mod.blaze(p);
        if (has(p, 'deep') && depth < 0 && !play.caught && (play.deep || hooks.ball()[N.state] !== BALL_IN_AIR)) {
          if (!play.deep) play.deep = play.normal = p[N.my_accel];
          if (hooks.ball()[N.state] !== BALL_IN_AIR) {                // no faster while a pass is on its way: he would run past it
            const more = Math.min(DEEP_MOST, -depth / 20 * (play.te ? DEEP_YARD_TE : DEEP_YARD));
            if (depth < -DEEP_FROM) play.far = true;
            play.deep = Math.max(play.deep, play.normal * (1 + more));
            if (!play.edge && depth < -DEEP_EDGE_FROM) {
              play.edge = true;
              play.deep = Math.max(play.deep, fastestOf(...(play.te ? [7] : [8, 9])) * ((onLegend ? DEEP_EDGE_LEGEND : DEEP_EDGE) - DEEP_SLOWER * Math.max(0, 10 - (Number(field(p[N.pmap], 'speed')) || 0))));
            }
          }
          p[N.my_accel] = play.deep / clamp(p[N.jforce], 1, 1.3);             // some routes already push him harder
        }
        // A deep ball: no faster than when it was thrown, and he settles under it instead of running past.
        if (play.far && !play.caught && hooks.arc && hooks.ball()[N.state] === BALL_IN_AIR) {
          if (!play.thrownAt) play.thrownAt = Math.max(1, Math.abs(p[N.hspeed]));
          p[N.hspeed] = clamp(p[N.hspeed], -play.thrownAt * DEEP_AFTER, play.thrownAt * DEEP_AFTER);
          const arc = inst(hooks.arc), past = depthOf({ x: arc[N.bounce_x] }) - depth;
          if (past > -DEEP_SETTLE && past < 100 && Math.abs(arc[N.bounce_y] - p.y) < 60) p[N.hspeed] *= DEEP_BRAKE;
        }
        if (Number(p[N.position]) === POS_QB) {
          const ball = hooks.ball();
          if (ball[N.state] === BALL_IN_AIR && !play.thrown) {
            play.thrown = true;
            if (has(p, 'run') && performance.now() - (play.moved || -1000) < 200) helped(p, 'run');
          }
        }
        if (has(p, 'burst')) {
          const going = runner === p && depth > -BURST_FOR;
          if (going && !play.burst) { play.burst = p[N.my_accel]; p[N.my_accel] *= BURST; }
          else if (!going && play.burst) { p[N.my_accel] = play.burst; play.burst = 0; }
          if (going && mod.dash) mod.dash(p);
          if (going && depth < -60) helped(p, 'burst');
        }
        if (runner && has(p, 'grader')) {
          if (p[N.anim] === ANIM_ENGAGED) play.pushed = true;
          if (play.pushed && runner !== p && depthOf(runner) < -60) helped(p, 'grader');
        }
        if (!has(p, 'pancake') || !runner || p.brbPlay.flat || p[N.anim] !== ANIM_ENGAGED || !(p[N.tackling] > 0)) return;
        const now = performance.now();
        if (!p.brbPlay.met) p.brbPlay.met = now;
        if (now - p.brbPlay.met < 200) return;
        p.brbPlay.flat = true;
        if (Math.random() >= PANCAKES) return;
        helped(p, 'pancake');
        const man = inst(p[N.tackling]);
        man[N.tackling] = p[N.tackling] = NOBODY;
        window[hooks.setAnim](man, p, 4);
        window[hooks.setAnim](p, p, 2);
        if (mod.runOver) mod.runOver(p, man);
      },
    };
  }
  // CHEATS: coaching credits and attributes, for a career that has switched them on. That is for good: the mark is kept in
  // the mod's own storage, and nothing here can take it off. The screens are in src/menu/71-cheats.js.
  // The team as a file is here too, but needs no cheats: a career that imported one is marked for good instead.
  // Unlike the rest of the mod this does change the career save, by setting the game's own values and letting it save.
  const TRAITS = ['NONE', 'EXPERIENCE', 'TALENT SPOTTER', 'MOTIVATOR', 'NEGOTIATOR', 'FAN FAVORITE', 'PHYSIO', 'LIKEABLE', 'POSITIVE', 'SCOUT'];
  const JOBS = { 1: 'QB', 2: 'RB', 3: 'TE', 4: 'WR', 5: 'OL', 6: 'DL', 7: 'LB', 8: 'DB', 9: 'DB', 10: 'K', 100: 'HEAD COACH', 101: 'DEFENSE COACH', 102: 'OFFENSE COACH' };
  const MOST_CREDITS = 999, TEAM_FILE = 'better-bowl-team';
  const INJURIES = ['ON', 'FEWER', 'OFF'], FEWER_INJURIES = 1 / 3;       // the setting, and how many of them FEWER leaves
  // What can be changed: the game's name for it, ours, lowest, highest, step.
  const PLAYER = [['speed', 'SPEED', 1, 10, 1], ['strength', 'STRENGTH', 1, 10, 1], ['skill', 'SKILL', 1, 10, 1], ['stamina', 'STAMINA', 1, 10, 1], ['attitude', 'MORALE', 0, 100, 10], ['condition', 'CONDITION', 0, 100, 10], ['potential', 'POTENTIAL', 1, 10, 1]];
  const COACH = [['rating', 'STARS', 1, 10, 1], ['trait', 'TRAIT', 0, 9, 1], ['attitude', 'MORALE', 0, 100, 10], ['age', 'AGE', 35, 70, 1]];

  function installCheats(N, hooks, team, six) {
    const mod = window.__brb, need = ['coach_credit', 'start_year', 'year_stagger', 'matchcount', 'map_options', 'roster', 'stafflist'];
    if (!mod || !team.read || ['set', 'save', 'at', 'gameId'].some((name) => !hooks[name]) || need.some((name) => typeof N[name] !== 'string')) {
      console.warn('[brb] cheats not available: game functions not found');
      return;
    }
    const get = (map, key) => window[team.read](map, key);
    const loaded = () => { const game = hooks.game(); return game && game[N.roster] >= 0 && window[hooks.at](game[N.roster], 0) >= 0 ? game : null; };
    const idOf = (game) => careerId(N, team, game);
    const list = (kind) => {
      const game = loaded(), ids = [];
      for (let i = 0; game && i < 80; i++) {
        let map;
        try { map = window[hooks.at](game[N[kind === 'coaches' ? 'stafflist' : 'roster']], i); } catch (e) { break; }
        if (!(map >= 0)) break;
        ids.push(map);
      }
      return ids;
    };
    const saveNow = (game) => window[hooks.save](game, game);
    const fields = (kind) => (kind === 'coaches' ? COACH : PLAYER);
    const isOn = () => {
      const game = loaded();
      if (!game) return false;
      const id = idOf(game), played = Number(game[N.matchcount]) || 0, last = mod.cheaters()[id];
      if (last === undefined) return false;
      if (played > last) mod.keepCheater(id, played);
      return true;
    };
    const put = (map, [key, , low, high], value) => {
      const top = `max_${key}`, rated = RATINGS.includes(key);            // above 10 only with 6 star potential
      const v = clamp(Math.round(value), low, rated ? (potential(map) >= 12 ? six.limit(map) : 10) : high);
      window[hooks.set](map, key, v);
      if (get(map, top) !== undefined && get(map, top) < v) window[hooks.set](map, top, v);      // his potential goes up with him
    };
    // Half a star of potential up or down. It never drops below what he already is.
    const potential = (map) => (hooks.potentialStars ? Math.floor(window[hooks.potentialStars]({}, {}, map)) : 0);
    const movePotential = (map, by) => {
      const was = potential(map), limit = six.limit(map);
      for (let i = 0; i < 60 && (potential(map) - was) * by <= 0; i++) {
        const open = RATINGS.filter((key) => (by > 0 ? get(map, `max_${key}`) < limit : get(map, `max_${key}`) > get(map, key)))
          .sort((a, b) => (get(map, `max_${a}`) - get(map, `max_${b}`)) * by);
        if (!open.length) return;
        window[hooks.set](map, `max_${open[0]}`, get(map, `max_${open[0]}`) + by);
      }
    };
    const change = (fn, fallback) => { try { return fn(); } catch (e) { console.warn('[brb] cheat did not work', e); return fallback; } };
    // The team as a file, and back: players, coaches and the club. A player already on the team, by his number for life or by
    // name and position, gets his ratings back. Anyone else is signed if there is room, or takes the place of one of yours.
    const playerId = (map) => ['randnum', 'position', 'skin'].map((key) => get(map, key)).join('|');
    const LIMITS = [...RATINGS, ...RATINGS.map((key) => `max_${key}`)];
    const LOOKS = { age: [18, 99], face_x: [0, 100], face_y: [0, 100] };       // lowest and highest
    const DEAL = { contract: [0, 10], salary: [0, 200] };                      // years left, and millions
    const HISTORY = ['career_games', ...STAT_KEYS.map((key) => `career_${key}`), ...AWARDS.map(([key]) => key)];
    const thisYear = ['season_games', ...STAT_KEYS.flatMap((key) => [`season_${key}`, `stat_${key}`]), 'xp', 'xp_gain', 'skill_points', 'injury_week', 'suspended', 'hof'];
    const NEW_MAN = { creditcost: 0, resting: 0, signed_year: -1, outtrade_pick: 0, intrade_pick: 0, flash_time: -9999, meetingdone: 0, scouted: 0, backup: 0 };
    const STAFF = { ...LOOKS, attitude: [0, 100], rating: [1, 10], trait: [0, 9], contract: [0, 10], xp_level: [0, 100] };
    const CLUB = { coach_credit: [0, 1e6], salary_cap: [150, 200], boost_salary_cap: [0, 1000], fans: [0, 100], coach_rating: [0, 1000],
      ...Object.fromEntries(['stadium', 'training', 'rehab'].flatMap((key) => [[`facility_${key}`, [0, 10]], [`facility_upgraded_${key}`, [0, 10]]])) };
    const BIG_CAP = 150, SPOTS = [10, 12];                                     // the game's own room: 12 on your team with a salary cap above this
    const within = (v, [low, high]) => clamp(Math.round(v), low, high);
    const numbers = (map, keys) => Object.fromEntries(keys.map((key) => [key, Number(get(map, key))]).filter(([, v]) => Number.isFinite(v)));
    const nameOf = (map) => `${get(map, 'fname')} ${get(map, 'lname')}`;
    const exportTeam = () => {
      const game = loaded();
      return {
        file: TEAM_FILE, version: 1,
        players: list('players').map((map) => ({
          id: playerId(map), name: nameOf(map), position: get(map, 'position'),
          ...numbers(map, [...LIMITS, 'attitude', 'condition', 'xp_level', ...Object.keys(LOOKS), ...Object.keys(DEAL), ...HISTORY]),
          ...(six.ownLimit ? Object.fromEntries(RATINGS.map((key) => [`max_${key}`, six.ownLimit(map, key)])) : {}),       // his next coach lends it again
          badges: mod.badges.saved(map),
        })),
        coaches: list('coaches').map((map) => ({ id: playerId(map), name: nameOf(map), position: get(map, 'position'), ...numbers(map, Object.keys(STAFF)) })),
        club: { ...Object.fromEntries(Object.keys(CLUB).map((key) => [key, Number(game[N[key]])]).filter(([, v]) => Number.isFinite(v))), draft_picks: [0, 1, 2].map((i) => Number((game[N.draft_picks] || [])[i]) || 0) },
      };
    };
    // Everything in the file is checked before anything changes. A number the game can't use is made to fit, so an odd one
    // from a real career never stops the file. Anything that is no number stops it. Returns what to tell the player.
    function importTeam(text) {
      let data = null;
      try { data = JSON.parse(text); } catch (e) { /* not one of ours */ }
      if (!data || data.file !== TEAM_FILE || data.version !== 1 || !Array.isArray(data.players) || !data.players.length || data.players.length > 60) return 'THAT IS NOT A TEAM FILE.';
      const { players, coaches = [], club = {} } = data;                       // files from before had only players
      const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
      const fine = (p, keys) => keys.every((key) => p[key] === undefined || Number.isFinite(p[key]));
      const known = Object.values(BADGES).flat().map(([id]) => id);
      const person = (p, low, high) => isMap(p) && /^\d{1,9}\|\d{1,3}\|\d$/.test(p.id) && typeof p.name === 'string' && /^[^\p{C}]{1,40}$/u.test(p.name) && !!p.name.trim() && Number.isInteger(p.position) && p.position >= low && p.position <= high;
      const player = (p) => person(p, 1, 10) && RATINGS.every((key) => Number.isFinite(p[key])) && fine(p, [...LIMITS, 'attitude', 'condition', 'xp_level', ...Object.keys(LOOKS), ...Object.keys(DEAL), ...HISTORY])
        && Array.isArray(p.badges) && p.badges.length <= 2 && p.badges.every((b) => known.includes(b));
      const bad = players.find((p) => !player(p)) || (Array.isArray(coaches) && coaches.length <= 10 ? coaches.find((p) => !(person(p, 100, 102) && fine(p, Object.keys(STAFF)))) : {});
      const picks = isMap(club) ? club.draft_picks : null;
      if (bad !== undefined) return `${typeof (bad && bad.name) === 'string' ? bad.name.slice(0, 20).toUpperCase() : 'SOMEONE'} IS DAMAGED IN THAT FILE. NOTHING CHANGED.`;
      if (!isMap(club) || !fine(club, Object.keys(CLUB)) || !(picks === undefined || (Array.isArray(picks) && picks.length === 3 && picks.every((n) => Number.isFinite(n))))) return 'THAT FILE IS DAMAGED. NOTHING CHANGED.';
      if (!mod.backUp()) return 'COULD NOT MAKE A BACKUP. NOTHING CHANGED.';
      const game = loaded(), career = idOf(game);
      const putter = (map) => (key, value) => window[hooks.set](map, key, value);
      const putAll = (put, p, ranges) => { for (const key of Object.keys(ranges)) if (p[key] !== undefined) put(key, within(p[key], ranges[key])); };
      const putWho = (put, p) => {
        const [randnum, , skin] = p.id.split('|').map(Number), [first, ...rest] = p.name.trim().split(' ');
        put('fname', rest.length ? first : '');
        put('lname', rest.length ? rest.join(' ') : first);
        for (const [key, value] of Object.entries({ randnum, skin, position: p.position })) put(key, value);
      };
      const sign = (kind) => { const map = window[hooks.newRecord](); window[hooks.addTo](game[N[kind]], map); return map; };
      const canSign = !!hooks.newRecord && !!hooks.addTo;

      for (const key of Object.keys(CLUB)) if (club[key] !== undefined && Number.isFinite(Number(game[N[key]]))) game[N[key]] = within(club[key], CLUB[key]);
      if (club.salary_cap > BIG_CAP || players.length > SPOTS[0]) game[N.salary_cap] = 200;        // the only two there are, and it takes the big one to have that many
      else if (club.salary_cap !== undefined) game[N.salary_cap] = BIG_CAP;
      if (picks && Array.isArray(game[N.draft_picks])) picks.forEach((n, i) => { game[N.draft_picks][i] = within(n, [0, 9]); });
      for (const p of coaches) {
        let map = list('coaches').find((m) => get(m, 'position') === p.position);
        if (map === undefined) {
          if (!canSign) continue;
          map = sign('stafflist');
          for (const [key, value] of Object.entries({ teamid: -1, flash_time: -9999, condition: 100, rating: 1, trait: 0, attitude: 75, contract: 3, xp_level: 1 })) putter(map)(key, value);
        }
        const put = putter(map);
        putWho(put, p);
        putAll(put, p, STAFF);
        for (const key of ['xp', 'xp_gain']) put(key, 0);
      }

      const all = list('players');
      const spots = new Map(), taken = new Set(), open = () => all.filter((m) => !taken.has(m)), at = (m) => get(m, 'position');
      const fill = (find) => { for (const p of players) { const m = spots.has(p) ? undefined : find(p); if (m !== undefined) { spots.set(p, m); taken.add(m); } } };
      fill((p) => open().find((m) => playerId(m) === p.id) ?? open().find((m) => nameOf(m) === p.name && at(m) === p.position));
      const back = new Set(spots.keys());
      fill((p) => open().find((m) => at(m) === p.position));
      fill(() => open().find((m) => all.filter((other) => at(other) === at(m)).length > 1));          // never the last one at his position
      let room = SPOTS[Number(game[N.salary_cap]) > BIG_CAP ? 1 : 0] - all.length;
      const like = all[0], signed = new Set();
      fill((p) => {
        if (!canSign || room-- <= 0) return undefined;
        const map = sign('roster'), put = putter(map);
        for (const [key, value] of Object.entries({ ...NEW_MAN, teamid: get(like, 'teamid'), contract: 3, salary: 5, attitude: 75 })) put(key, value);
        signed.add(p);
        return map;
      });
      for (const [p, map] of spots) {
        const put = putter(map);
        if (!back.has(p)) {
          putWho(put, p);
          put('xp_level', Math.max(1, Math.round(p.xp_level || 1)));
          putAll(put, p, LOOKS);
          if (signed.has(p) && p.age === undefined) for (const [key, value] of Object.entries({ age: 25, face_x: 0, face_y: 0 })) put(key, value);
          for (const key of HISTORY) put(key, clamp(p[key] || 0, -1e6, 1e6));
          for (const key of thisYear) put(key, 0);
        }
        putAll(put, p, DEAL);
        for (const key of LIMITS) put(key, within(p[key] ?? p[key.replace('max_', '')], [1, six.limit(map)]));
        if (p.attitude !== undefined) put('attitude', clamp(p.attitude, 0, 100));
        put('condition', p.condition > 0 ? Math.min(p.condition, 100) : 100);                 // below 0 is weeks out injured: he comes back healthy
        put('injury_week', 0);
        mod.badges.keep(career, map, p.badges);
      }
      mod.keepPeople(career, Number(game[N.matchcount]) || 0, peopleOf(N, team, game));        // still the same career
      mod.keepImport(career);
      saveNow(game);
      const left = players.length - spots.size, more = data.club ? ', COACHES AND CLUB' : '';
      return left ? `${spots.size} PLAYERS${more} IMPORTED. NO ROOM FOR ${left}.` : `ALL ${spots.size} PLAYERS${more} IMPORTED.`;
    }
    // Injuries: off, or most of them passed over. Someone already hurt heals as usual.
    const roll = hooks.injured && window[hooks.injured];
    if (roll) window[hooks.injured] = function () {
      const level = change(() => (isOn() ? INJURIES.indexOf(mod.injuries()) : 0), 0);
      if (level === 2 || (level === 1 && Math.random() >= FEWER_INJURIES)) return false;
      return roll.apply(this, arguments);
    };
    else console.warn('[brb] injuries not found: that cheat does nothing');
    mod.cheats = {
      exportTeam: () => change(() => JSON.stringify(exportTeam(), null, 1), ''),
      importTeam: (text) => change(() => (loaded() ? importTeam(text) : 'LOAD A CAREER FIRST.'), 'THAT DID NOT WORK.'),
      imported: () => change(() => !!loaded() && mod.imported(idOf(loaded())), false),
      loaded: () => change(() => !!loaded(), false),
      on: () => change(isOn, false),
      turnOn: () => change(() => {
        const game = loaded();
        if (!game || !mod.backUp()) return false;                          // a copy of the career from before, or no cheats
        mod.keepCheater(idOf(game), Number(game[N.matchcount]) || 0);
        return true;
      }, false),
      credits: () => change(() => Math.floor(Number(loaded()[N.coach_credit]) || 0), 0),
      addCredits: (n) => change(() => {
        if (!isOn()) return;
        const game = loaded();
        game[N.coach_credit] = Math.max(Number(game[N.coach_credit]) || 0, Math.min(MOST_CREDITS, (Number(game[N.coach_credit]) || 0) + n));
        saveNow(game);
      }),
      // Everyone of a kind ('players' or 'coaches'), ready to draw.
      people: (kind) => change(() => list(kind).map((map) => ({
        name: `${get(map, 'fname')} ${get(map, 'lname')}`.toUpperCase(),
        job: `${JOBS[get(map, 'position')] || ''}${kind === 'players' ? `   ${window[team.stars]({}, {}, map) / 2} STARS` : ''}`,
        values: fields(kind).map(([key, label]) => {
          const v = key === 'potential' ? potential(map) : Math.floor(Number(get(map, key)) || 0);
          return { label, text: key === 'trait' ? TRAITS[v] || 'NONE' : key === 'rating' || key === 'potential' ? `${v / 2} STARS` : String(v) };
        }),
      })), []),
      step: (kind, person, field, by) => change(() => {
        const map = list(kind)[person], f = fields(kind)[field];
        if (!isOn() || map === undefined || !f) return;
        if (f[0] === 'potential') { movePotential(map, by); saveNow(loaded()); return; }
        const now = Number(get(map, f[0])) || 0, next = now + by * f[4];
        put(map, f, f[0] === 'trait' ? (next + TRAITS.length) % TRAITS.length : next);
        saveNow(loaded());
      }),
      max: (kind, person) => change(() => {
        const map = list(kind)[person];
        if (!isOn() || map === undefined) return;
        if (kind === 'players') for (const key of RATINGS) window[hooks.set](map, `max_${key}`, six.limit(map));
        for (const f of fields(kind)) if (!['trait', 'age', 'potential'].includes(f[0])) put(map, f, RATINGS.includes(f[0]) ? TOP_RATING : f[3]);
        saveNow(loaded());
      }),
    };
  }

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
  const NO_DEFENSE = 1, SEVEN = 2;
  const POS_LINEBACKER = 7, POS_CORNER = 8;
  const BLITZ_CHANCE = 0.3;      // share of 7 on 7 plays
  const DOUBLE_BLITZ = 0.3;      // share of those with two linebackers
  // The game's number for a kind of object or a screen, from its own lists of them.
  function listed(name, least = 50) {
    for (const k of Object.keys(window)) {
      const holder = read(window, k);
      if (!holder || typeof holder !== 'object' || holder.window === holder) continue;
      let lists = [];
      try { lists = Object.values(holder); } catch (e) { continue; }
      for (const list of lists) {
        if (!Array.isArray(list) || list.length < least || !list[0] || typeof list[0] !== 'object') continue;
        const at = list.findIndex((o) => o && typeof o === 'object' && Object.values(o).includes(name));
        if (at >= 0) return at;
      }
    }
    return -1;
  }
  function playerRemover(N, practice) {
    let all, playerId, destroy, shadow;
    const noteId = listed('obj_notification');
    const boxId = listed('obj_messagebox');       // the game's own message box, for hiding buttons under it
    for (const k of Object.keys(window)) {
      const s = source(read(window, k));
      if (!s.includes('"s_destroy_match_objects"')) continue;
      [, all, playerId] = /= (\w+)\(\s*(\d+)\s*\)/.exec(s) || [];
      if (all && window.__brb) window.__brb.boxOpen = () => {
        try {
          const up = (id) => Object.keys(window[all](id) || {}).length;
          // NEW RECORD and the like count as message boxes too. In a match they only sit in a corner, so they hide nothing.
          return up(boxId) > (noteId >= 0 && window.__brb.roomName && window.__brb.roomName() === 'rm_match' ? up(noteId) : 0);
        } catch (e) { return false; }
      };
      [, destroy] = /(\w+)\(\s*\w+,\s*\d+\s*\)/.exec(s) || [];
      [, shadow] = new RegExp(`(\\w+)\\(\\s*\\w+\\.${N.my_shadow}\\s*\\)`).exec(s) || [];
      break;
    }
    if (!all || !destroy) console.warn('[brb] players can not be removed: practice always has a full defense');
    // The function that lines up one offensive player and picks his route.
    const lineUp = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 2 && source(fn).includes('"route_fb_flat2"');
    });
    if (!lineUp || !N.te_blocking) console.warn('[brb] routes not found: tight ends may stay in to block in 7 on 7');
    // A tight end blocks when a running back lines up on his side. Line him up again as if none did.
    function sendOut(end, players) {
      if (!lineUp || !N.te_blocking || !end[N.te_blocking]) return;
      const backs = players.filter((p) => p[N.offense] !== false && p[N.position] === POS_RB);
      backs.forEach((p) => { p[N.position] = 0; });
      try { end[N.te_blocking] = false; window[lineUp](end, end); } finally { backs.forEach((p) => { p[N.position] = POS_RB; }); }
    }
    return () => {
      practice.blitzers = new Set();
      if (!all || !destroy || !practice.defense) return;
      const inLine = (p) => (p[N.offense] === false ? p[N.position] === POS_LINE_RUSHER : p[N.inum] >= 4 && p[N.inum] <= 7);
      const players = Object.values(window[all](Number(playerId))).filter(Boolean);
      if (practice.defense === SEVEN) {
        players.filter((p) => p[N.offense] !== false && (p[N.inum] === 8 || p[N.inum] === 10)).forEach((end) => sendOut(end, players));
        const backers = players.filter((p) => p[N.offense] === false && p[N.position] === POS_LINEBACKER);
        const count = Math.random() < BLITZ_CHANCE ? (Math.random() < DOUBLE_BLITZ ? 2 : 1) : 0;
        while (backers.length && practice.blitzers.size < count) practice.blitzers.add(backers.splice(Math.floor(Math.random() * backers.length), 1)[0]);
      }
      for (const p of players) {
        if (practice.defense === NO_DEFENSE ? p[N.offense] !== false : !inLine(p)) {
          // Linebackers without a man blitz. In 7 on 7 they cover the nearest receiver, like a cornerback.
          if (practice.defense === SEVEN && !practice.blitzers.has(p) && p[N.offense] === false && p[N.position] === POS_LINEBACKER) p[N.position] = POS_CORNER;
          continue;
        }
        try { if (shadow) window[shadow](p[N.my_shadow]); } catch (e) { /* it had none */ }
        window[destroy](p);
      }
      // The game's linemen can only block line rushers, so a blitzer becomes one.
      for (const p of practice.blitzers) p[N.position] = POS_LINE_RUSHER;
    };
  }

  // What the weather does to a play, shown on the field and in replays: gusts blowing over the field and past the ball in the wind, a wet ball that drips,
  // a frosted one that sheds flakes, a splash or a puff where it lands, and snow kicked up by anyone who runs.
  const DROP = 0xffd08a, FLAKE = 0xffffff, FAINT = 0xc4dcc4;         // blue, green, red
  const PIXEL = 2;                                  // the game draws its art at twice its size
  const SPLASH_TIME = 380;                          // ms
  function installWeatherLooks(N, hooks, badges) {
    const mod = window.__brb, S = mod && mod.sprites && mod.sprites(), practice = mod && mod.practice;
    if (!S) { console.warn('[brb] sprites not found: weather only shows as signs'); return; }
    const draw = window[S.draw];
    let splash = null, wasUp = false, blownAt = 0, blown = 0, pace = 16, drawnFrame = -1;
    const inReplay = () => !!(mod.replaying && mod.replaying());
    const heading = (sky) => { const angle = Number(sky[N.wind_dir]) * Math.PI / 4; return [Math.round(Math.cos(angle)), -Math.round(Math.sin(angle))]; };   // -1, 0 or 1 across and down
    // A line of whole game pixels: straight, or in steps when the wind blows at a slant. x, y is its front, ux and uy where it goes.
    function line(self, x, y, ux, uy, many, colour, alpha) {
      if (ux && uy) { for (let n = 0; n < many; n++) S.fill(self, x - ux * n * PIXEL, y - uy * n * PIXEL, PIXEL, PIXEL, colour, alpha); return; }
      const long = many * PIXEL, back = long - PIXEL;
      S.fill(self, x - (ux > 0 ? back : 0), y - (uy > 0 ? back : 0), ux ? long : PIXEL, uy ? long : PIXEL, colour, alpha);
    }
    // Gusts crossing the whole screen. Their speed is how hard the wind pushes a pass: twice the push, twice as fast. Drawn once a frame, with the first player.
    // They blow over the field at one speed, whatever the camera does: the same patch of gusts, WIDE by HIGH, again and again.
    const FASTEST = 300;                                       // px a second, in the worst wind
    const WIDE = 1120, HIGH = 700, EDGE = 80;                  // EDGE: more than the length of a gust, so none goes while its tail still shows
    function wind(self, sky, now) {
      const view = mod.view, force = windShare(Number(sky[N.wind]));
      if (!(force > 0) || !view || view.frame === drawnFrame) return;
      drawnFrame = view.frame;
      const took = now - blownAt;
      blownAt = now;
      pace = took > 200 ? 16 : pace + (Math.min(50, took) - pace) * 0.1;      // frames never take quite the same time: evened out, or the gusts shake
      blown += pace / 1000;
      const [ux, uy] = heading(sky), slant = ux && uy ? Math.SQRT1_2 : 1, wrap = (v, size) => ((v % size) + size) % size;
      for (let i = 0; i < 15 * force; i++) {
        const gone = blown * FASTEST * force * (0.85 + (i % 4) * 0.1) * slant, side = i % 2 ? PIXEL : -PIXEL;
        const left = view.x - EDGE + wrap(i * 0.618 * WIDE + gone * ux - view.x, WIDE), top = view.y - EDGE + wrap((i * 0.381 + 0.13) * HIGH + gone * uy - view.y, HIGH);
        // A long line, and a short one trailing it a pixel to the side.
        const front = Math.round((4 + (i % 3) * 3 + force * 9) * slant), gap = Math.round(3 * slant), tail = Math.round((4 + (i % 2) * 2) * slant), behind = (front + gap) * PIXEL;
        for (let x = left; x < view.x + view.w + EDGE; x += WIDE) for (let y = top; y < view.y + view.h + EDGE; y += HIGH) {
          line(self, x, y, ux, uy, front, FLAKE, 1);
          line(self, x - ux * behind - (uy ? side : 0), y - uy * behind + (ux && !uy ? side : 0), ux, uy, tail, FAINT, 1);
        }
      }
    }
    const share = (now, time, i, of) => (now / time + i / of) % 1;       // where one bit is on its way, 0 to 1
    const dot = (self, x, y, size, colour, alpha) => S.fill(self, x - size / 2, y - size / 2, size, size, colour, alpha);
    function onBall(ball, sky, x, y, now) {
      const type = Number(sky[N.type]), wind = windShare(Number(sky[N.wind])), flying = (inReplay() ? mod.replayedBall() === 'flying' : ball[N.state] === BALL_IN_AIR) && ball[N.height] > 1;
      if (wasUp && !flying && type && !(inReplay() ? mod.replayedBall() === 'held' : ball[N.holder] > 0)) splash = { x: ball.x, y: ball.y, at: now };
      wasUp = flying;
      if (splash) {
        const t = (now - splash.at) / SPLASH_TIME;
        if (t >= 1) splash = null;
        else for (let i = -3; i <= 3; i++) dot(ball, splash.x + i * 6 * t, splash.y - Math.sin(t * Math.PI) * (12 - Math.abs(i) * 2), type === 2 ? 3 : 2, type === 2 ? FLAKE : DROP, 1 - t);
      }
      if (!flying) return;
      if (wind > 0 && !badges.steady()) {
        const [ux, uy] = heading(sky), slant = ux && uy ? Math.SQRT1_2 : 1, many = Math.ceil(wind * 7);
        for (let i = 0; i < many; i++) {
          const t = share(now, 370 / wind, i * 0.618, 1), at = (t - 0.5) * 80 * slant, lane = ((i * 7) % 5 - 2) * 6 * slant;
          line(ball, x + ux * at - uy * lane, y + uy * at + ux * lane, ux, uy, Math.round((3 + wind * 6) * slant), FLAKE, Math.sin(t * Math.PI) * 0.75);
        }
      }
      if (type === 1) {
        S.fill(ball, x - 4, y - 3, 4, 2, DROP, 0.9);                            // the shine
        for (let i = 0; i < 4; i++) { const t = share(now, 340, i, 4); S.fill(ball, x - 7 + i * 4, y + 4 + t * 20, 2, 4, DROP, 1 - t); }
      } else if (type === 2) {
        S.fill(ball, x - 5, y - 3, 8, 2, FLAKE, 0.95);                          // the frost
        for (let i = 0; i < 4; i++) { const t = share(now, 480, i, 4); dot(ball, x - 6 + i * 4 + Math.sin(t * 9 + i) * 3, y + 3 + t * 18, 2, FLAKE, 1 - t); }
      }
    }
    // Solid bits that shrink: the game may be in the middle of colouring his shirt, which can't draw anything see-through.
    function atHisFeet(p, sprite, x, y, sy, now) {
      let vx = p[N.hspeed], vy = p[N.vspeed];
      if (inReplay()) {                                        // there he is only moved from spot to spot
        const was = p.brbWas || p;
        if (now - (p.brbSnowAt || 0) < 8) return;
        [vx, vy] = [p.x - was.x, p.y - was.y];
        p.brbWas = { x: p.x, y: p.y };
      }
      const speed = Math.hypot(vx, vy);
      if (!(speed > (inReplay() ? 0.4 : 0.9)) || now - (p.brbSnowAt || 0) < 8) return;
      p.brbSnowAt = now;
      const back = -vx / speed, floor = y + S.feet(sprite) * Math.abs(sy) - 2, id = Number(p.id) || 0;
      for (let i = 0; i < 3; i++) {
        const t = share(now + id * 97, 360, i, 3), size = t < 0.5 ? 3 : 2;
        S.fill(p, x + back * (4 + t * 14) + ((id + i * 5) % 7 - 3), floor - Math.sin(t * Math.PI) * 7, size, size, FLAKE, 1);
      }
    }
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      const sky = self && on('weather') && !practice.active && hooks.safe(() => hooks.weather(), null);
      if (!sky) return draw.apply(this, arguments);
      const now = performance.now();
      if (self[N.anim] >= 0 && sprite === self[N.sprite_index] && !hooks.match()[N.kicking]) hooks.safe(() => wind(self, sky, now));
      if (Number(sky[N.type]) === 2 && self[N.anim] >= 0 && self[N.anim] !== 4 && sprite === self[N.sprite_index]) hooks.safe(() => atHisFeet(self, sprite, x, y, sy, now));
      const result = draw.apply(this, arguments);
      if (alpha === 1 && sx === 2 && self[N.dragdist] !== undefined) hooks.safe(() => { if (self === hooks.ball() && !hooks.match()[N.kicking]) onBall(self, sky, x, y, now); });
      return result;
    };
  }

  // BONUS CC: coaching credits you earn count double on Extreme and triple on LEGEND. Every credit the game hands out while
  // you play (after a game, for the title, when a maxed out player levels up) flies across the screen as a coin worth so much,
  // and is added when it lands. So the coin is made worth more, and nothing in the career is touched directly.
  // The credits for winning the Retro Bowl go by the whole season instead: its easiest game says how much they count.
  // BONUS XP does the same for what your players and both coordinators learn from a game.
  const CREDIT_COIN = 1, BONUS_EXTREME = 2, BONUS_LEGEND = 3;      // the other kind of coin is half a star for a coach
  const TITLE_CREDITS = 10;                                        // what the game pays for the title, in one coin without a sound

  function installBonuses(N, hooks, team, legend) {
    const practice = (window.__brb && window.__brb.practice) || {};
    const level = () => (legend.active() ? BONUS_LEGEND : Number(hooks.game()[N.op_difficulty]) === EXTREME ? BONUS_EXTREME : 1);
    const times = (option) => (!on(option) || practice.active ? 1 : level());
    const mod = window.__brb, year = () => Number(hooks.game()[N.year]), over = hooks.gameOver && window[hooks.gameOver];
    if (over) window[hooks.gameOver] = function () {               // counted with BONUS off too, so it can be turned on later
      hooks.safe(() => { const career = !practice.active && mod.careerNow(); if (career) mod.keepHard(career, year(), Math.min(level(), mod.hard(career, year()) || BONUS_LEGEND)); });
      return over.apply(this, arguments);
    };
    const title = () => (on('bonus') && !practice.active ? mod.hard(mod.careerNow(), year()) || level() : 1);
    bonusXp(hooks, team, () => hooks.safe(() => times('bonusXp'), 1));
    const parts = [N.des_x, N.des_y, N.value, N.type, N.pmap].map((name) => `.${name} = `);
    const key = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 10 && parts.every((part) => source(fn).includes(part));
    });
    if (!key) { console.warn('[brb] BONUS CC not available: credit coins not found'); return; }
    const coin = window[key];                                   // (self, other, x, y, to x, to y, worth, kind, record, sound)
    window[key] = function (...args) {
      if (Number(args[7]) === CREDIT_COIN) args[6] = Number(args[6]) * hooks.safe(() => (Number(args[6]) === TITLE_CREDITS && !args[9] ? title() : times('bonus')), 1);
      return coin.apply(this, args);
    };
  }

  // One function adds up everyone's XP after a game, so what it adds is made bigger while it runs. Levels you buy and XP
  // from messages keep the size the game shows. Past 5 stars it doesn't count (31-six-stars.js): that one uses hooks.plain.
  function bonusXp(hooks, team, times) {
    const over = hooks.gameOver && window[hooks.gameOver];
    if (!over || !hooks.set || !team.read) { console.warn('[brb] BONUS XP not available: player records not found'); return; }
    window[hooks.gameOver] = function () {
      const more = times();
      if (more === 1) return over.apply(this, arguments);
      const set = window[hooks.set];
      Object.assign(hooks, { xpTimes: more, plain: { set } });
      window[hooks.set] = function (record, key, value) {
        if (key !== 'xp_gain') return set.apply(this, arguments);
        const had = Number(window[team.read](record, key)) || 0;
        return set.call(this, record, key, value > had ? had + (value - had) * more : value);
      };
      try { return over.apply(this, arguments); } finally { window[hooks.set] = set; Object.assign(hooks, { xpTimes: 1, plain: null }); }
    };
  }

  // CLUTCH: late in a close game the other team's drives lean toward an ending that leaves the result up to you. Their drives
  // are dice rolls, a few plays each. This rolls once more when a drive starts, and in 2 of 3 bends the plays that go against it:
  //   hold   behind or tied: they don't score out of reach, and don't run out the clock
  //   push   ahead by one score: they keep moving, as long as you would have time to answer
  // A drive that isn't picked goes the game's own way, so a stop or a dagger can still happen.
  // A picked drive also leaves you about TIME_TO_ANSWER if you were tied, or ahead and they push, and if there was that much when they got the ball.
  const CLUTCH_PLAYOFFS = 1, CLUTCH_SEASON = 2;                  // the setting: these, or 3 for both
  const LATE = 120;                                              // seconds left in the 4th quarter
  const PICKED = 2 / 3, PUSH_ODDS = 0.6;                         // how many drives, and how many of those push when you are ahead
  const ONE_SCORE = 8;
  const TIME_TO_ANSWER = { legend: 30, extreme: 35, other: 45 };  // seconds left for you, by difficulty,
  const LESS = 3, MORE = 8;                                       // and each drive leaves up to this much less or more
  const SPREAD = 0.6;                                             // how much of the time above that is left after a play, at least
  const KICK = 6, QUICK_STOP = 6;                                // the step before a field goal, and seconds a stop takes
  const NO_DEFENDER = -4, FIELD_END = 50;

  function installClutch(N, hooks, legend) {
    const names = ['quarter', 'minutes', 'seconds', 'time_subtract', 'team_score', 'drives', 'week', 'last_week_regular', 'comm_defender', 'had_ot_possession', 'scrimmage'];
    const lost = names.filter((name) => typeof N[name] !== 'string');
    const original = hooks.drive && window[hooks.drive];
    if (!original || lost.length) { console.warn('[brb] CLUTCH not available:', lost.join(', ') || 'no drives'); return; }

    let plan = null;                                             // for one drive of theirs: { match, drive, hold, push, time, start }
    const theirs = (match) => Number(match[N.possession]) !== Number(match[N.human_team]);
    const lead = (match) => { const me = Number(match[N.human_team]), s = match[N.team_score]; return Number(s[me]) - Number(s[1 - me]); };
    const left = (match) => Number(match[N.minutes]) * 60 + Number(match[N.seconds]) - Number(match[N.time_subtract] || 0);
    const usual = () => TIME_TO_ANSWER[legend.active() ? 'legend' : Number(hooks.game()[N.op_difficulty]) === EXTREME ? 'extreme' : 'other'];
    function wanted() {
      const setting = window.__brb && window.__brb.clutch ? window.__brb.clutch() : 0, game = hooks.game();
      const practice = window.__brb && window.__brb.practice;
      if (!setting || !game || (practice && practice.active)) return false;
      return (setting & (Number(game[N.week]) > Number(game[N.last_week_regular]) ? CLUTCH_PLAYOFFS : CLUTCH_SEASON)) > 0;
    }
    function planFor(match) {
      const quarter = Number(match[N.quarter]), ahead = lead(match);
      if (!theirs(match) || !wanted() || Math.abs(ahead) > ONE_SCORE) return null;
      const overtime = quarter >= 5;
      if (!overtime && (quarter !== 4 || left(match) > LATE)) return null;
      const drive = `${quarter}|${match[N.drives]}|${match[N.team_score].join()}`;
      if (!plan || plan.match !== match || plan.drive !== drive) {
        const hold = Math.random() < PICKED;
        plan = { match, drive, hold, push: hold && !overtime && ahead > 0 && Math.random() < PUSH_ODDS, time: Math.round(usual() - LESS + Math.random() * (LESS + MORE)), start: left(match) };
      }
      return plan;
    }
    // Would you still have a real chance if they scored this many now?
    function answerable(match, points) {
      const after = lead(match) - points;
      if (after >= 0) return true;
      // The game's own overtime: a touchdown wins a season game at once.
      if (Number(match[N.quarter]) >= 5 && points > 3 && !on('nflOt') && Number(hooks.game()[N.week]) <= Number(hooks.game()[N.last_week_regular])) return false;
      if (Number(match[N.quarter]) >= 5) return !match[N.had_ot_possession] || !Number(match[N.had_ot_possession][Number(match[N.human_team])]);
      return after >= -ONE_SCORE && left(match) >= plan.time;
    }
    const giveUp = (match) => { match[N.comm_defender] = NO_DEFENDER; match[N.comm_stage] = LOST_IT; };     // a fumble, a sack or a pick
    function bend(match, now, spot, clock) {
      const end = Number(match[N.comm_stage]), reached = spot + Number(match[N.comm_gain]);
      const gained = [NEW_SPOT, SCORED, ...BEAT_A_DEFENDER].includes(end), touchdown = end === SCORED || (gained && reached >= FIELD_END);
      if (gained && now.hold) {
        const bleeding = Number(match[N.quarter]) === 4 && lead(match) < 0 && left(match) < plan.time;       // you'd never see the ball again
        if (touchdown ? answerable(match, 7) : !bleeding) return;
        match[N.scrimmage] = spot;
        match[N.time_subtract] = Math.min(Number(match[N.time_subtract] || 0), clock + QUICK_STOP);
        // Close enough to kick: only a turnover keeps them from a field goal you couldn't answer.
        if (spot > 0 && !answerable(match, 3)) giveUp(match);
        else { match[N.comm_defender] = NO_DEFENDER; match[N.comm_stage] = STOPPED; }
      } else if (now.push && (end === STOPPED || end === LOST_IT)) {
        const score = reached >= FIELD_END;
        if (!answerable(match, 7)) return;                       // no time left for you: they have to earn it
        match[N.comm_defender] = NO_DEFENDER;
        if (!score) match[N.scrimmage] = reached;
        match[N.comm_stage] = score ? SCORED : NEW_SPOT;
      }
    }
    // While you are tied, or ahead and they push, their plays can't take the clock below what you need to answer a score. Neither can a score
    // that leaves you behind by one. (The clock runs down between their plays, so it has to be kept up as they go.) Each play
    // takes part of what is above that. Did they start with less? Then the clock is the game's: it must not stand still for them.
    function leaveTime(match, clock) {
      const now = planFor(match);
      if (Number(match[N.quarter]) !== 4 || !now || !now.hold || now.start < now.time || (lead(match) > 0 && !now.push)) return;
      const step = Number(match[N.comm_stage]), keep = now.time + Math.max(0, clock - now.time) * SPREAD, short = Math.min(keep, clock) - left(match), after = lead(match) - (step === SCORED ? 7 : step === KICK ? 3 : 0);
      if (short > 0 && (lead(match) >= 0 || (step === SCORED && after >= -ONE_SCORE))) match[N.time_subtract] = Math.max(0, Number(match[N.time_subtract] || 0) - short);
    }
    window[hooks.drive] = function (match) {
      const clock = left(match);
      const before = hooks.safe(() => {
        const now = planFor(match), step = Number(match[N.comm_stage]);
        if (now && now.hold && step === KICK && !answerable(match, 3)) giveUp(match);
        return now && step === SERIES ? { now, spot: Number(match[N.scrimmage]), clock: Number(match[N.time_subtract] || 0) } : null;
      }, null);
      const result = original.apply(this, arguments);
      hooks.safe(() => { if (theirs(match)) leaveTime(match, clock); });          // first, or the play looks like it took all their time
      if (before) hooks.safe(() => { if (theirs(match)) bend(match, before.now, before.spot, before.clock); });
      hooks.safe(() => { if (theirs(match)) leaveTime(match, clock); });
      return result;
    };
    if (window.__brb) window.__brb.clutchPlan = () => plan;
  }

  // RECEIVING and RUSHING on a tight end's or receiver's page, the way the game does it for a running back. The game has
  // always counted their runs, it just never showed them. RECEIVING is what opens first.
  const TAB_LEFT = 316, TAB_RIGHT = 397, TAB_TOP = 232;       // where the game keeps the two buttons
  const KINDS = ['stat_', 'season_', 'career_'];              // the page's three columns

  function installReceiverRushing(N, hooks, team) {
    const mod = window.__brb, words = hooks.words && window[hooks.words];
    if (!words || !hooks.newList || !hooks.addRow || !hooks.shownKey || !team.read || !['lines', 'stat_type', 'stat_view'].every((name) => typeof N[name] === 'string')) {
      console.warn('[brb] stats page not found: no rushing stats for receivers');
      return;
    }
    let tabs = [], shown = null;
    // The player on the page, if he is a tight end or a receiver.
    const receiver = () => {
      const game = hooks.game(), map = game ? game[N.player_profile] : -1;
      return map >= 0 && [3, 4].includes(Number(window[team.read](map, 'position'))) ? { game, map } : null;
    };
    // Someone new on the page: start with what he caught. The game makes the columns first, then the buttons.
    const open = () => {
      const his = receiver(), game = hooks.game(), now = game ? game[N.player_profile] : null;
      if (his && shown !== now) game[N.stat_view] = 1;
      shown = now;
      return his;
    };
    const tab = (self) => self && (tabs.includes(self) || (self.y === TAB_TOP && (self.x === TAB_LEFT || self.x === TAB_RIGHT)));     // 43-button-rows.js moves them
    // The column the game is writing, up to its fumbles, with his runs in place of his catches.
    const rewrite = (self, map) => {
      const say = (key) => words(self, self, key), of = (key) => Number(window[team.read](map, KINDS[self[N.stat_type]] + key)) || 0;
      const old = [], runs = of('rush_attempts'), yards = Math.round(of('rush_yards'));     // like the game: the average of the yards it shows
      for (let i = 0; i < 12; i++) { const row = window[hooks.at](self[N.lines], i); if (typeof row !== 'string') break; old.push(row); }
      const list = window[hooks.newList](), row = (key, value) => window[hooks.addRow](list, `${say(key)}: ${value}`);
      window[hooks.addRow](list, `shad_${say('ui_Rushing')}`);
      for (const line of old.slice(1, -5)) window[hooks.addRow](list, line);          // this week's opponent, or the games played
      row('ui_stat_attempts', runs);
      row('ui_stat_yards', yards);
      row('ui_stat_average', (runs ? yards / runs : 0).toFixed(1));
      row('ui_stat_longest', Math.round(of('rush_longest')));
      row('ui_stat_touchdowns', of('rush_touchdowns'));
      row('ui_stat_fumbles', of('fumbles'));
      self[N.lines] = list;                                    // the game's own next rows, his returns, go on this one
    };
    window[hooks.words] = function (self, other, key) {
      if (key === 'ui_Passing' || key === 'ui_Rushing') {
        const swap = tab(self) && hooks.safe(() => {
          if (!open()) return false;
          tabs = tabs.filter((t) => t.x !== self.x).concat(self);
          return key === 'ui_Passing';
        });
        if (swap) return words.call(this, self, other, 'ui_Receiving');
      } else if (key === 'ui_stat_fumbles' && self && self[N.lines] >= 0 && self[N.stat_type] >= 0) {
        hooks.safe(() => { const his = open(); if (his && his.game[N.stat_view] === 2) rewrite(self, his.map); });
      }
      return words.apply(this, arguments);
    };
    // Told by src/menu/90-placement.js after a frame: is a player's stats page open? The game hides the two buttons as it makes them.
    mod.statTabs = (onPage) => {
      if (onPage && receiver()) for (const t of tabs) t[hooks.shownKey] = true;
      if (!onPage) { shown = null; tabs = []; }
    };
  }

  // The end of a season. The game rates everyone on receiving and rushing yards, but only on the touchdowns they caught or threw,
  // and its table of the season only shows what tight ends and receivers caught. Here the runs count, and show the way a back's do.
  const RUN_ROWS = { l_attcmp: ['attempts', 'rush_attempts'], l_yards: ['yards', 'rush_yards'], l_tds: ['touchdowns', 'rush_touchdowns'] };
  function installSeasonRushing(N, hooks, team) {
    const of = (map, key) => Number(window[team.read](map, `season_${key}`)) || 0;
    const rate = hooks.awards && window[hooks.awards];
    if (rate && hooks.set && team.read) window[hooks.awards] = function () {
      const men = hooks.safe(() => hooks.team().map((map) => [map, of(map, 'touchdowns'), of(map, 'rush_touchdowns')]).filter(([, , runs]) => runs > 0), []);
      const put = (sum) => { for (const [map, caught, runs] of men) window[hooks.set](map, 'season_touchdowns', caught + (sum ? runs : 0)); };
      put(true);
      try { return rate.apply(this, arguments); } finally { put(false); }                 // only while it does the ratings
    };
    else console.warn('[brb] season ratings not found: rushing touchdowns do not count');

    const write = hooks.text && window[hooks.text], names = Object.keys(RUN_ROWS);
    if (!write || !hooks.newList || !hooks.addRow || !team.read || ![...names, 'l_pname', 'l_pos'].every((name) => typeof N[name] === 'string')) {
      console.warn('[brb] season table not found: no rushing stats for receivers there');
      return;
    }
    const done = new WeakSet();
    const fill = (self) => {
      const at = (name, i) => window[hooks.at](self[N[name]], i), men = hooks.team().filter((map) => [3, 4].includes(Number(window[team.read](map, 'position'))));
      const lists = names.map(() => window[hooks.newList]());
      for (let i = 0; i < 40 && typeof at('l_pname', i) === 'string'; i++) {
        const his = [3, 4].includes(Number(at('l_pos', i))) && window[team.read](men[0], 'lname') === at('l_pname', i) ? men.shift() : null;
        names.forEach((name, n) => window[hooks.addRow](lists[n], his === null ? at(name, i) : RUN_ROWS[name].map((key) => Math.round(of(his, key))).join('/')));
      }
      names.forEach((name, n) => { self[N[name]] = lists[n]; });
    };
    window[hooks.text] = function (self) {
      if (self && self[N.l_attcmp] >= 0 && !done.has(self)) { done.add(self); hooks.safe(() => fill(self)); }
      return write.apply(this, arguments);
    };
    // The names over their columns, the ones a back has. The kicker's yards share a name with theirs, so only between these two.
    const HEADS = { short_Receptions: 'short_RecepCarries', tla_Yards: 'short_YardsRush', short_Touchdowns: 'short_TdsRush' };
    const words = hooks.words && window[hooks.words];
    let theirs = false;
    if (words) window[hooks.words] = function (self, other, key) {
      if (!self || !(self[N.l_attcmp] >= 0)) return words.apply(this, arguments);
      if (key === 'short_Receptions') theirs = true; else if (key === 'short_Average') theirs = false;
      return words.call(this, self, other, theirs && HEADS[key] || key);
    };
  }

  // BY SEASON: a player's stats one season at a time. The game only keeps his current season and his career, so after every
  // game the mod writes down his season so far, in its own storage. Drawn by src/menu/78-season-stats.js.
  // The order is how a season is stored: add new ones at the end.
  const STAT_KEYS = [
    'attempts', 'complete', 'yards', 'longest', 'touchdowns', 'fumbles', 'int', 'sacks', 'tackles', 'rush_attempts', 'rush_yards', 'rush_longest',
    'rush_touchdowns', 'return_attempts', 'return_yards', 'return_longest', 'return_tds', 'attempts_XP', 'complete_XP',
  ];
  const AWARDS = [['rings', 'RING'], ['mvp', 'MVP'], ['opoy', 'OPOY'], ['dpoy', 'DPOY'], ['roty', 'ROTY'], ['rbmvp', 'RBMVP'], ['pro_bowl', 'PRO BOWL'], ['all_pro', '1ST AP'], ['all_pro2', '2ND AP'], ['mip', 'MIP']];       // the last four: 47-better-awards.js. Add new ones at the end
  const DIFFICULTIES = ['DY', 'EA', 'M', 'H', 'EX', 'L'];        // dynamic first, as the game numbers them, then LEGEND
  const rate = (part, all, digits, times = 1) => (all ? (part * times / all).toFixed(digits) : '-');
  // The tables: a heading, and what goes under it.
  const TABLES = {
    PASSING: [['ATT', (s) => s.attempts], ['CMP', (s) => s.complete], ['PCT', (s) => rate(s.complete, s.attempts, 0, 100)], ['YDS', (s) => s.yards], ['AVG', (s) => rate(s.yards, s.complete, 1)],     // for each completion, like the game
      ['TD', (s) => s.touchdowns], ['INT', (s) => s.int], ['LNG', (s) => s.longest], ['SCK', (s) => s.sacks]],
    RUSHING: [['ATT', (s) => s.rush_attempts], ['YDS', (s) => s.rush_yards], ['AVG', (s) => rate(s.rush_yards, s.rush_attempts, 1)], ['TD', (s) => s.rush_touchdowns], ['LNG', (s) => s.rush_longest], ['FUM', (s) => s.fumbles]],
    RECEIVING: [['REC', (s) => s.attempts], ['YDS', (s) => s.yards], ['AVG', (s) => rate(s.yards, s.attempts, 1)], ['TD', (s) => s.touchdowns], ['LNG', (s) => s.longest], ['FUM', (s) => s.fumbles]],
    RETURNS: [['RET', (s) => s.return_attempts], ['YDS', (s) => s.return_yards], ['AVG', (s) => rate(s.return_yards, s.return_attempts, 1)], ['TD', (s) => s.return_tds], ['LNG', (s) => s.return_longest]],
    KICKING: [['FGA', (s) => s.attempts], ['FGM', (s) => s.complete], ['PCT', (s) => rate(s.complete, s.attempts, 0, 100)], ['LNG', (s) => s.longest], ['XPA', (s) => s.attempts_XP], ['XPM', (s) => s.complete_XP]],
    BLOCKING: [['BLOCKS', (s) => s.tackles]],
    DEFENSE: [['TCK', (s) => s.tackles], ['SCK', (s) => s.sacks], ['INT', (s) => s.int], ['FF', (s) => s.fumbles]],
  };
  const NOT_PER_GAME = ['PCT', 'AVG', 'LNG'];
  const TABLES_OF = { 1: ['PASSING', 'RUSHING'], 2: ['RUSHING', 'RECEIVING', 'RETURNS'], 3: ['RECEIVING', 'RUSHING', 'RETURNS'], 4: ['RECEIVING', 'RUSHING', 'RETURNS'], 5: ['BLOCKING'], 10: ['KICKING'] };

  const POSITIONS = { 1: 'QB', 2: 'RB', 3: 'TE', 4: 'WR', 5: 'OL', 6: 'DL', 7: 'LB', 8: 'DB', 9: 'DB', 10: 'K' };

  function installSeasonStats(N, hooks, team, legend) {
    const mod = window.__brb, over = hooks.gameOver && window[hooks.gameOver];
    if (!mod || !mod.seasons || !over || !team.read || !hooks.at || typeof N.hoflist !== 'string') { console.warn('[brb] BY SEASON not available: player records not found'); return; }
    const number = (map, key) => Number(window[team.read](map, key)) || 0;
    const idOf = (map) => ['randnum', 'position', 'skin'].map((key) => window[team.read](map, key)).join('|');       // his number for life, as for badges
    const statsOf = (map, kind) => STAT_KEYS.map((key) => Math.round(number(map, kind + key)));
    const awardsOf = (map) => AWARDS.map(([key]) => number(map, key));
    const famous = (game) => {
      const out = [];
      for (let i = 0; i < 200; i++) {
        let map;
        try { map = window[hooks.at](game[N.hoflist], i); } catch (e) { break; }
        if (!(map >= 0)) break;
        out.push(map);
      }
      return out;
    };
    // This season's row. had: the awards he came into it with, so a new one can be put next to the season he won it in.
    // A man who sat out the whole season has one with 0 games: MOST IMPROVED tells him from a new player by it.
    // levels: how many of its games he played at each difficulty. level: that of the game that just ended.
    const writeDown = (rows, map, year, level) => {
      const kept = rows.filter((row) => row.year < year), now = rows.find((row) => row.year === year);        // later ones are from a save that was put back
      const games = number(map, 'season_games'), levels = DIFFICULTIES.map((_, i) => (now && now.levels && now.levels[i]) || 0);
      if (level in levels && games > (now ? now.games : 0)) levels[level]++;
      kept.push({ year, age: number(map, 'age'), games, levels, had: now ? now.had : awardsOf(map), stats: statsOf(map, 'season_') });
      return kept;
    };
    const record = (roster) => {
      const game = hooks.game(), career = mod.careerNow();
      if (!game || !career || mod.practice.active) return;
      const level = legend.active() ? DIFFICULTIES.length - 1 : Number(game[N.op_difficulty]);
      const year = Number(game[N.year]), players = { ...mod.seasons(career) };
      for (const map of roster) players[idOf(map)] = writeDown(players[idOf(map)] || [], map, year, level);
      const here = new Set([...hooks.team(), ...famous(game)].map(idOf));
      for (const [id, rows] of Object.entries(players)) if (!rows.length || (!here.has(id) && rows[rows.length - 1].year < year - 1)) delete players[id];    // gone for good
      mod.keepSeasons(career, players);
    };
    window[hooks.gameOver] = function () {
      const result = over.apply(this, arguments);
      hooks.safe(() => record(hooks.team()));
      return result;
    };

    // The season before this one, for MOST IMPROVED: how many games and what he did in them. null if the mod did not see it.
    mod.seasonBefore = (map) => {
      const year = Number(hooks.game()[N.year]), row = (mod.seasons(mod.careerNow())[idOf(map)] || []).filter((one) => one.year < year).pop();
      return row ? { games: row.games, stats: Object.fromEntries(STAT_KEYS.map((key, i) => [key, row.stats[i] || 0])) } : null;
    };

    // To the next player (1) or the one before (-1), like the arrows of the game's own page, but without the wait for a click.
    mod.turnPlayer = (step) => {
      const game = hooks.game(), turn = hooks[step > 0 ? 'nextPlayer' : 'lastPlayer'];
      if (!turn || !hooks.team().includes(game[N.player_profile])) return false;
      window[turn](game, game);
      return true;
    };
    // The facts above the table: [what, how much].
    const factsOf = (map, mine, season) => {
      const me = {}, stars = (name) => (name && window[name] ? String(window[name](me, me, map) / 2) : '-');
      const facts = [['AGE', number(map, 'age')], ['SEASON', season], ['RATING', stars(team.stars)]];
      if (mine) facts.push(['POTENTIAL', stars(hooks.potentialStars)], ['LEVEL', number(map, 'xp_level')], ['CONTRACT', `$${number(map, 'salary')}M (${number(map, 'contract')}Y)`], ['CONDITION', `${Math.round(number(map, 'condition'))}%`]);
      return facts.map(([what, value]) => [what, String(value)]);
    };
    // For the page: the player who is open, or null. per: 0 for totals, or what he did for this many games.
    mod.seasonGames = () => (Number(hooks.game()[N.last_week_regular]) || 18) - 1;     // a week each, and one off
    mod.bySeason = (per) => {
      try {
        const game = hooks.game(), map = game ? game[N.player_profile] : -1, career = mod.careerNow();
        if (!(map >= 0) || !career) return null;
        const id = idOf(map), mine = hooks.team().includes(map);
        const rows = (mine && !mod.practice.active ? writeDown((mod.seasons(career)[id] || []), map, Number(game[N.year])) : mod.seasons(career)[id] || []).filter((row) => row.games);
        const named = (values) => Object.fromEntries(STAT_KEYS.map((key, i) => [key, values[i] || 0]));
        const total = named(statsOf(map, 'career_')), games = number(map, 'career_games'), awards = awardsOf(map);
        const won = (from, to) => AWARDS.map(([key, name], i) => ({ key, name, n: to[i] - (from[i] || 0) })).filter(({ n }) => n > 0);        // the page draws them as pictures
        const mostly = (some) => {                              // the difficulty of most of the games in these rows, the harder one if two are even
          const sums = DIFFICULTIES.map((_, i) => some.reduce((n, row) => n + ((row.levels && row.levels[i]) || 0), 0)), most = Math.max(...sums);
          return most ? DIFFICULTIES[sums.lastIndexOf(most)] : '-';
        };
        const missing = games - rows.reduce((n, row) => n + row.games, 0);
        // His first year here, after as many as it takes to play the games from before.
        const first = rows.length ? rows[0].year - Math.ceil(Math.max(0, missing) / mod.seasonGames()) : 0, began = Number(game[N.start_year]) || 2022;
        const lines = rows.map((row, i) => ({ name: `${row.year - first + 1} (${began + row.year})`, age: row.age, games: row.games, level: mostly([row]), stats: named(row.stats), won: won(row.had, i + 1 < rows.length ? rows[i + 1].had : awards) }));
        if (missing > 0) {                                      // from before the mod kept count: the rest of his career in one row
          const rest = { ...total };
          for (const line of lines) for (const key of STAT_KEYS) rest[key] = /longest/.test(key) ? -1 : Math.max(0, rest[key] - line.stats[key]);
          if (!lines.length) for (const key of STAT_KEYS) rest[key] = total[key];
          lines.unshift({ name: 'EARLIER', age: '-', games: missing, level: '-', stats: rest, won: [] });      // his awards from then are in the line above the table
        }
        const season = rows.length ? rows[rows.length - 1].year - first + 1 : Math.max(1, Math.ceil(missing / mod.seasonGames()));
        const badges = mod.badges && mod.badges.profile(), worn = badges ? badges.list.filter(([badge]) => badges.picked.includes(badge)).map(([badge, name]) => ({ id: badge, name })) : [];
        const position = number(map, 'position'), tables = TABLES_OF[position] || ['DEFENSE', 'RETURNS'];
        const cells = (line, table) => [line.name, line.age, per || line.games, line.level, ...TABLES[table].map(([head, of]) => {
          const v = of(line.stats);
          return v === -1 ? '-' : per && !NOT_PER_GAME.includes(head) ? rate(v, line.games, per === 1 ? 1 : 0, per) : v;
        })].map(String).concat([line.won]);
        return {
          facts: factsOf(map, mine, season), badges: worn, awards: won([], awards),
          id, ...Object.fromEntries([['first', 'fname'], ['last', 'lname']].map(([key, from]) => [key, String(window[team.read](map, from)).toUpperCase()])), name: `${POSITIONS[position] || ''} - ${window[team.read](map, 'fname')} ${window[team.read](map, 'lname')}`.toUpperCase(), earlier: missing > 0,
          tables: tables.map((table) => ({
            title: table, heads: ['YEAR', 'AGE', 'G', 'DIF', ...TABLES[table].map(([head]) => head), ''], rows: lines.map((line) => cells(line, table)),
            total: cells({ name: 'CAREER', age: '', games, level: mostly(rows), stats: total, won: [] }, table),
          })),
        };
      } catch (e) { return null; }
    };
  }
  // NFL OT: the NFL's overtime (2025 on). A coin toss, then both teams get the ball, even after a touchdown. After that the
  // next lead wins. A defensive score or a safety on the first drive ends it too.
  // The game already keeps who has had the ball, but only asks in the playoffs: here it always counts.
  // One difference: if a quarter's worth of overtime runs out before the second team has the ball, they still get their drive.
  const OVERTIME = 5, KICK_STEP = 1, NEW_QUARTER = 13, OVERTIME_WON = 17;    // the game's quarter and steps

  function installOvertime(N, hooks) {
    const lost = ['quarter', 'team_score', 'had_ot_possession', 'last_week_regular'].filter((name) => typeof N[name] !== 'string');
    // The question itself: a small function that reads the week and who has had the ball.
    const both = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 2 && ['had_ot_possession', 'last_week_regular'].every((name) => source(fn).includes(`.${N[name]}`)) && source(fn).includes('return false');
    });
    const drive = hooks.drive && window[hooks.drive];
    if (!both || !drive || lost.length) { console.warn('[brb] NFL OT not available:', lost.join(', ') || 'no drives'); return; }
    const practice = (window.__brb && window.__brb.practice) || {};
    const wanted = () => on('nflOt') && !practice.active;
    const has = (match) => Number(match[N.possession]);
    // The team with the ball counts: a pick six is that team's turn.
    const had = (match, team) => has(match) === team || Number(match[N.had_ot_possession][team]) === 1;
    const bothHad = (match) => had(match, 0) && had(match, 1);
    const lead = (match) => Number(match[N.team_score][0]) - Number(match[N.team_score][1]);

    const original = window[both];
    window[both] = function (match) {
      return wanted() ? hooks.safe(() => bothHad(match), true) : original.apply(this, arguments);
    };

    let waiting = false, kicker = null;
    window[hooks.drive] = function (match, other) {
      const run = () => drive.apply(this, arguments);
      if (!wanted() || Number(match[N.quarter]) < OVERTIME) return run();
      if (waiting) return undefined;
      const step = Number(match[N.comm_stage]), first = Number(match[N.quarter]) === OVERTIME;
      if (step === NEW_QUARTER && first && lead(match) === 0 && kicker === null && window.__brb.coinToss) {
        waiting = true;
        window.__brb.coinToss((youKick) => {
          const me = Number(match[N.human_team]);
          waiting = false;
          kicker = youKick ? me : 1 - me;
          try { window[hooks.drive](match, other); } finally { kicker = null; }
        });
        return undefined;
      }
      if (step === KICK_STEP) {                                  // a kickoff is next, and this team kicks
        if (kicker !== null) { match[N.possession] = kicker; kicker = null; }
        const ahead = lead(match) === 0 ? null : lead(match) > 0 ? 0 : 1;
        if (ahead !== null && (ahead !== has(match) || bothHad(match))) match[N.comm_stage] = OVERTIME_WON;
      }
      if (step === NEW_QUARTER && !first && !bothHad(match)) {   // time ran out on the first drive: play on, as the playoffs do
        const game = hooks.game(), weeks = game[N.last_week_regular];
        game[N.last_week_regular] = -1;
        try { return run(); } finally { game[N.last_week_regular] = weeks; }
      }
      return run();
    };
  }
  // The other side in practice is the scout team: called PRC, white from helmet to socks, skin too.
  // Its colours are changed where the match keeps them, so every defender picks them up. All of it
  // is in memory only, and leaving practice reloads the page.
  const KIT = ['helmet', 'shirt', 'sleeve', 'pants', 'logo', 'stripe', 'socks1', 'socks2'];
  function scoutKit(N, game) {
    const side = game[N.playerteamindex] === 1 ? 'away' : 'home';   // the kit the defense is given
    const names = [...KIT.map((part) => `col_${part}_${side}`), `col_pants_${side}_b`];
    for (const name of names) {
      const colour = game[N[name]];
      if (Array.isArray(colour)) colour[0] = colour[1] = colour[2] = 1;
    }
  }

  // Facemasks are a fixed grey in the sprites, which no kit colour reaches. The scout team's few mask
  // pixels are drawn once more, with the game's recolouring told to turn that grey into the (white) logo.
  const MASK = 158;
  const NEAR = 12;         // some browsers add a little noise to pixels a page reads; no other colour is this close
  // Joins neighbouring pixels into as few rectangles as possible: [left, top, width, height].
  function joinPixels(pixels) {
    const rows = [], done = [];
    for (const [x, y] of pixels) {                 // they come row by row, left to right
      const last = rows[rows.length - 1];
      if (last && last[1] === y && last[0] + last[2] === x) last[2]++; else rows.push([x, y, 1, 1]);
    }
    for (const row of rows) {
      const above = done.find((d) => d[0] === row[0] && d[2] === row[2] && d[1] + d[3] === row[1]);
      if (above) above[3]++; else done.push(row);
    }
    return done;
  }
  function whiteMasks(N, practice) {
    const S = window.__brb.sprites && window.__brb.sprites();
    let recolour = null;
    const uses = new RegExp(`(\\w+)\\(\\s*global\\.${N.colorLogo},\\s*0\\.5,\\s*0,\\s*0\\s*\\)`);
    for (const k of Object.keys(window)) {
      const m = uses.exec(source(read(window, k)));
      if (m) { recolour = m[1]; break; }
    }
    if (!S || !N.colorLogo || !recolour) { console.warn('[brb] facemasks keep their colour'); return; }
    const cache = new Map();
    const maskOf = (sprite, frame) => {
      const id = `${sprite}:${Math.floor(frame)}`;
      if (!cache.has(id)) {
        const spots = [];
        let loaded = false;
        try {
          const p = S.pixels(sprite, frame);
          for (let i = 0; i < p.data.length; i += 4) {
            if (p.data[i + 3] > 0) loaded = true;
            if ([0, 1, 2].every((c) => Math.abs(p.data[i + c] - MASK) <= NEAR)) spots.push([p.x + i / 4 % p.w, p.y + Math.floor(i / 4 / p.w)]);
          }
        } catch (e) { /* unreadable art: leave the masks alone */ loaded = true; }
        if (!loaded) return spots;                 // the art is still loading: look again next frame
        if (!cache.size) {                         // read the art of the other player sprites now, not mid-play
          for (let near = sprite - 15; near <= sprite + 15; near++) try { S.pixels(near, 0); } catch (e) { /* no such sprite */ }
        }
        cache.set(id, joinPixels(spots));
      }
      return cache.get(id);
    };
    const whole = window[S.draw];
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      const result = whole.apply(this, arguments);
      if (!practice.active || !self || self[N.offense] !== false || sprite !== self[N.sprite_index] || angle) return result;
      const spots = maskOf(sprite, frame);
      if (!spots.length) return result;
      const logo = window.global[N.colorLogo], set = window[recolour];
      set(logo, MASK / 255, MASK / 255, MASK / 255);
      for (const [left, top, w, h] of spots) S.part(self, sprite, frame, left, top, w, h, x, y, sx, sy, alpha, 0.3 / Math.max(w, h));
      set(logo, 0.5, 0, 0);
      return result;
    };
  }

  // EXIT GAME on the options screen. In a browser the game asks to start a new game there, and CONFIRM wipes the career. In
  // the app the same button saves and goes back to the list of saves. Make it do that here too.
  // The button keeps its own copy of what it runs, so the question is what gets caught: instead of asking, run the button's
  // code once more as the app would.
  function installExit(hooks) {
    const key = Object.keys(window).find((k) => { const fn = read(window, k); return typeof fn === 'function' && source(fn).includes('"msg_NewGame"'); });
    const s = key ? source(window[key]) : '', flag = /global\.(\w+)/.exec(s), asks = /(\w+)\(\s*\w+,\s*\w+,\s*"",\s*\w+\(\w+,\s*\w+,\s*"msg_NewGame"\)/.exec(s);
    const ask = asks && read(window, asks[1]), words = hooks.words && read(window, hooks.words);
    if (!flag || typeof ask !== 'function' || typeof words !== 'function') { console.warn('[brb] EXIT GAME button not found: it still starts a new game'); return; }
    const exit = window[key], name = flag[1];
    window[asks[1]] = function (self, other, title, question) {
      const wipes = hooks.safe(() => window.global[name] && question === words(self, other, 'msg_NewGame'), false);
      if (!wipes) return ask.apply(this, arguments);
      window.global[name] = false;
      try { return exit.call(this, self, other); } finally { window.global[name] = true; }
    };
  }
  // Changed your mind? A button to go from the extra point to 2 points and back, and from a field goal to a play and back, on
  // 4th down or late in a half. The game only has it on 4th down and takes a timeout for it. Here it is free, there and back
  // once a down: each switch deals a new play, so more would let you shop for one.
  // BIG LEG: field goals from LONGER yards farther back than the game allows. Its 4th down question then offers the field goal
  // instead of a punt, and the button on the play screen punts.
  const LONGER = 15, FG_FROM = -2;                    // the game asks about a field goal from this spot on, in yards from midfield
  const EXTRA_POINT = 6, FIELD_GOAL_TRY = 1, EXTRA_POINT_TRY = 2, SWITCHES = 2;   // the game's down, and its two kinds of kick

  function installSwitchKick(N, hooks, badges) {
    const { setUpKick, setUpPlay, goForIt, kickIt, extraPoint, goButton, kickButton } = hooks;
    if (![setUpKick, setUpPlay, goForIt, kickIt, extraPoint, goButton, kickButton, hooks.create].every(Boolean) || !['timeouts', 'txt'].every((name) => typeof N[name] === 'string')) {
      console.warn('[brb] no switching between a kick and a play');
      return;
    }
    const practice = window.__brb.practice;
    let used = 0, switching = false, offered = false, from = null;      // offered: his question had the long field goal in it. from: the real spot while the game is told another
    const allowed = () => !practice.active && !hooks.game()[N.gamepractice] && used < SWITCHES;
    function show(match, { width, edge, size, sprite, y, object }, words) {
      const x = Number(match[N.drivedir]) === -1 ? edge : window[width]() - edge - window[size](sprite);
      window[hooks.create](x, y, 'Text', object);
      hooks.inst(object)[N.txt] = words;
    }
    const yours = (match) => Number(match[N.possession]) === Number(match[N.human_team]);
    // Too far for the game, but not for him.
    const far = (match) => match[N.scrimmage] <= 0 && match[N.scrimmage] >= FG_FROM - LONGER && !practice.active && !hooks.game()[N.gamepractice] && yours(match) && badges.farLeg();
    const lastBall = () => window.global[N.master_ball];
    const setUp = (key, after) => {
      const original = window[key];
      window[key] = function () {
        if (!switching) used = 0;
        offered = false;
        if (from !== null) { arguments[0][N.scrimmage] = from; from = null; }
        const before = lastBall();
        const result = original.apply(this, arguments);
        // At the end of a drive or a half the game stops here without lining anyone up. A real one has a new ball.
        hooks.safe(() => { const match = hooks.match(); if (lastBall() !== before && yours(match)) after(match); });
        return result;
      };
    };
    // The 4th down question: a field goal where it would offer to punt.
    const words = hooks.words && window[hooks.words], puntIt = (/\b(\w+)\(\s*\w+,\s*\w+,\s*5\s*\)/.exec(source(window[(/else\s*\{?\s*(\w+)\(/.exec(source(window[kickIt])) || [])[1]])) || [])[1];
    if (words && puntIt && hooks.swap) {
      window[hooks.words] = function (self, other, key) {
        if (key === 'matchmsg_PlayPunt' && hooks.safe(() => far(hooks.match()), false)) {
          offered = true;
          return window[hooks.swap](words.call(this, self, other, 'matchmsg_PlayFG'), '$down', words.call(this, self, other, 'down_4'));
        }
        return words.call(this, self, other, offered && key === 'Punt' ? 'Field Goal' : key);
      };
      const punt = window[puntIt];
      window[puntIt] = function (match, other, what) {
        if (what === 5 && offered) { offered = false; return window[setUpKick](match, other, FIELD_GOAL_TRY); }
        return punt.apply(this, arguments);
      };
    } else console.warn('[brb] 4th down question not found: BIG LEG only has its button');
    // Before 4th down a kick only makes sense when time runs out: the last minute of a half, or overtime.
    const hurry = (match) => { const q = Number(match[N.quarter]); return q > 4 || (q % 2 === 0 && Number(match[N.minutes]) < 1); };
    // The game makes its own button on 4th down with a timeout left.
    const hasOwn = (match) => Number(match[N.down]) === 4 && match[N.timeouts] > 0;
    setUp(setUpKick, (match) => {
      const kick = Number(match[N.kicking]);
      if (hasOwn(match) && kick === FIELD_GOAL_TRY) return;
      if (allowed() && (kick === FIELD_GOAL_TRY || kick === EXTRA_POINT_TRY)) show(match, goButton, kick === EXTRA_POINT_TRY ? 'Go For 2' : 'Go For It');
    });
    setUp(setUpPlay, (match) => {
      const down = Number(match[N.down]), long = far(match) && !offered, range = match[N.scrimmage] > 0 || long;          // past midfield
      if (match[N.kicking]) return;
      if (hasOwn(match)) { if (long) hooks.inst(kickButton.object)[N.txt] = 'Field Goal'; return; }
      if (!allowed()) return;
      if (down === EXTRA_POINT || down === 4 || (down >= 1 && down < 4 && range && hurry(match))) show(match, kickButton, down === EXTRA_POINT ? 'Kick For 1' : range ? 'Field Goal' : 'Punt');
    });
    const click = (key, instead) => {
      const original = window[key];
      window[key] = function (self) {
        const match = hooks.match();
        if (!yours(match)) return undefined;
        const left = match[N.timeouts], free = used < SWITCHES, spot = match[N.scrimmage];
        const long = key === kickIt && Number(match[N.down]) !== EXTRA_POINT && !offered && hooks.safe(() => far(match), false);
        used += 1;
        switching = true;
        offered = false;
        if (long) { from = spot; match[N.scrimmage] = 1; }                             // it would punt from here
        try { return instead && instead(match, self) ? undefined : original.apply(this, arguments); } finally {
          switching = false;
          if (from !== null) { match[N.scrimmage] = from; from = null; }
          if (free) match[N.timeouts] = left;
        }
      };
    };
    click(goForIt);
    click(kickIt, (match, self) => {
      if (Number(match[N.down]) !== EXTRA_POINT) return false;
      window[extraPoint](match, self);
      return true;
    });
  }

  // Room for BADGES and BY SEASON in the row of buttons at the bottom of a player's pages. The game's own buttons move over
  // and get a little narrower. Everything is in the game's half pixels.
  const ROW_Y = 232, ROW_H = 34, BACK_ENDS = 41;               // the row, and where its back arrow ends
  const OWN_ROW = [96, 192, 288, 384];                         // BENCH, STATS, MEETING and TRADE
  const ROW_OF_FIVE = { left: 48, step: 87, wide: 74 };
  const STAT_TABS = [316, 397], STAT_TABS_TO = [[327, 78], [408, 67]];  // the two kinds of stats. RECEIVING needs the wide one
  const MEDALS = [67, 111, 155, 199, 243, 289], MEDALS_TO = [64, 98, 129, 165, 201, 240];     // RINGS to RBMVP, the middle of each
  const MEDALS_Y = [241, 255], COUNT_X = 3;                    // the names, and the numbers under them, a little to the right

  function installButtonRows(N, hooks) {
    const mod = window.__brb, none = () => null;
    mod.editing = () => false;
    const buttonId = listed('ui_selectable'), textIds = ['obj_text', 'obj_text_exp'].map((name) => listed(name)), narrow = listed('spr_button_74');     // the game's own narrower button
    mod.badgeSpot = mod.seasonSpot = none;
    if (!hooks.all || !hooks.shownKey || buttonId < 0 || textIds.includes(-1) || narrow < 0 || typeof N.sprite_index !== 'string' || typeof N.image_xscale !== 'string' || typeof N.layer !== 'string' || !hooks.layerShown) {
      console.warn('[brb] bottom row not found: no BADGES or BY SEASON button');
      return;
    }
    const editorId = Number(hooks.editorId);
    mod.editing = () => { try { return editorId > 0 && Object.keys(window[hooks.all](editorId) || {}).length > 0; } catch (e) { return false; } };
    const every = (id) => Object.values(window[hooks.all](id) || {}).filter((o) => o && typeof o === 'object');
    const layerShown = window[hooks.layerShown];
    // The page holds buttons for every occasion, on layers it shows and hides.
    const row = () => every(buttonId).filter((b) => b.y === ROW_Y && b.x > BACK_ENDS && b[hooks.shownKey] && layerShown(b[N.layer])).sort((a, b) => a.x - b.x);
    const at = (list, xs) => list.length === xs.length && list.every((b, i) => b.x === xs[i]);
    // Where BADGES goes, or null: never while a player is being upgraded, or after it until you leave his page.
    let upgraded = null;
    mod.leftProfile = () => { upgraded = null; };
    mod.badgeSpot = () => {
      const his = mod.badges && mod.badges.profile(), { left, step, wide } = ROW_OF_FIVE;
      if (!his) return null;
      if (his.upgrading) upgraded = his.id;
      if (upgraded === his.id) return null;
      const buttons = row(), moved = OWN_ROW.map((_, i) => left + (i + 1) * step);
      if (at(buttons, OWN_ROW)) buttons.forEach((b, i) => { b[N.sprite_index] = narrow; b.x = moved[i]; });
      else if (buttons.length && buttons[0].x >= left + step) return [buttons[0].x - step, ROW_Y, wide, ROW_H];     // room as it is
      else if (!at(buttons, moved)) return null;
      return [left, ROW_Y, wide, ROW_H];
    };
    // Where BY SEASON goes: after the awards.
    mod.seasonSpot = () => {
      const tabs = row();
      if (!tabs.length) return [385, ROW_Y, 90, ROW_H];
      if (at(tabs, STAT_TABS)) {
        tabs.forEach((b, i) => { const [x, wide] = STAT_TABS_TO[i]; b[N.image_xscale] *= wide / b[N.sprite_width]; b.x = x; });
        for (const words of textIds.flatMap(every)) {
          const line = MEDALS_Y.indexOf(words.y), i = line < 0 ? -1 : MEDALS.indexOf(words.x - line * COUNT_X);
          if (i >= 0) words.x = MEDALS_TO[i] + line * COUNT_X;
        }
      } else if (!at(tabs, STAT_TABS_TO.map(([x]) => x))) return null;
      return [264, ROW_Y, 60, ROW_H];
    };
    // The game builds the whole page again for another player or kind of stats. Every button asks for its layer before the
    // page is drawn, so move them then: any later and they are seen jumping over.
    let movedAt = 0;
    const words = hooks.words && window[hooks.words];
    if (words) window[hooks.words] = function () { movedAt = 0; return words.apply(this, arguments); };       // a new page starts with its words, right after the old one
    window[hooks.layerShown] = function () {
      const now = performance.now();
      if (now - movedAt > 5) {
        movedAt = now;
        hooks.safe(() => {
          const page = mod.roomName ? mod.roomName() : '';
          if (page === 'rm_profile_player') mod.badgeSpot();
          else if (page === 'rm_stats_player') { if (mod.statTabs) mod.statTabs(true); mod.seasonSpot(); }
        });
      }
      return layerShown.apply(this, arguments);
    };
  }
  // Every receiver has his own route color, and his initials are written in it, so you can tell who runs what where routes
  // cross. Part of NEW PLAYS. The running back keeps the game's blue and a blocker its white.
  const ROUTE_COLORS = { 9: 0x3ce6ff, 11: 0xe07bff, 10: 0x3c9cff, 8: 0x9dff7a };      // by his place in the lineup: yellow, pink, orange, green (blue, green, red)

  function installRouteColors(N, hooks) {
    const world = window.global, sourceOf = (k) => { const fn = read(window, k); return typeof fn === 'function' ? source(fn) : ''; };
    const key = Object.keys(window).find((k) => { const s = sourceOf(k); return s.includes(`.${N.my_route_startx}`) && s.includes(`.${N.my_route_end_dir} = 999`) && s.includes('2.5'); });
    if (!key || !N.c_routes || !world) { console.warn('[brb] route drawing not found: every route has the same color'); return; }
    const draw = window[key], colorOf = (self) => (!on('plays') ? undefined : self[N.inum] === 2 ? world[N.c_routes_rb] : ROUTE_COLORS[self[N.inum]]);      // blue even when he lines up out wide
    window[key] = function (self) {
      const mine = colorOf(self), own = world[N.c_routes];
      if (mine === undefined) return draw.apply(this, arguments);
      world[N.c_routes] = mine;
      try { return draw.apply(this, arguments); } finally { world[N.c_routes] = own; }
    };
    // His initials: (self, other, x, y, words, wide, high, turn, four corner colors, alpha).
    const write = hooks.initials;
    if (!write) { console.warn('[brb] initials not found: they stay black'); return; }
    const text = window[write];
    window[write] = function (self, other, x, y, words, ...rest) {
      const mine = self && words && words === self[N.pos_name3] && !self[N.te_blocking] ? colorOf(self) : undefined;
      if (mine === undefined) return text.apply(this, arguments);
      text(self, other, x + 1.5, y + 1.5, words, ...rest);                      // the game's black behind it
      return text(self, other, x, y, words, ...rest.slice(0, 3), mine, mine, mine, mine, ...rest.slice(7));
    };
  }

  // POSITIONS: a back, tight end or receiver can start at one of the other two positions. One at a time: he fills
  // in for a starter, who sits, or takes an open spot. If he started himself, the next man at his own position starts for him. The mod keeps it per career, in its own storage, and answers when the
  // game asks for its starters. The screen is src/menu/80-positions.js.
  // He stays the player he is: his own position's speed, strength and badges, at a new spot on the field.
  const LINEUP = [['RB', 2, 0], ['TE', 3, 0], ['TE', 3, 1], ['WR', 4, 0], ['WR', 4, 1]];      // name, position, and best or second best there
  const MOVABLE = [2, 3, 4], SWITCHED = 0x3ce6ff;                // yellow: blue, green, red

  // Small letters for his own position on a player card, five rows each. The game's own are too big to fit beside his head.
  const TINY = {
    '(': ['01', '10', '10', '10', '01'], ')': ['10', '01', '01', '01', '10'],
    R: ['110', '101', '110', '101', '101'], B: ['110', '101', '110', '101', '110'], T: ['111', '010', '010', '010', '010'],
    E: ['111', '100', '110', '100', '111'], W: ['10001', '10001', '10101', '10101', '01010'],
  };

  function installOutOfPosition(N, hooks, team) {
    const mod = window.__brb, setUp = hooks.setUpPlayer, tag = hooks.tagBackups;
    const teCount = hooks.teCount;
    if (!mod || !mod.lineups || !setUp || !tag || !teCount || !hooks.set || !['starter', 'stars', 'read'].every((name) => team[name])) {
      console.warn('[brb] lineup not found: everyone plays his own position');
      return;
    }
    const field = (map, key) => window[team.read](map, key);
    const homeOf = (map) => Number(field(map, 'position'));
    const idOf = (map) => ['randnum', 'position', 'skin'].map((key) => field(map, key)).join('|');           // his number for life, as for badges
    const starsOf = (map) => Number(window[team.stars](null, null, map)) || 0;
    const fit = (map) => !(Number(field(map, 'condition')) < 0) && !Number(field(map, 'resting')) && !Number(field(map, 'suspended'));
    const ready = (map) => !!Number(field(map, 'resting')) && !(Number(field(map, 'condition')) < 0) && !Number(field(map, 'suspended'));      // benched, but could play
    const saved = () => { const career = mod.careerNow(); return (career && mod.lineups()[career]) || null; };

    // Who starts at each of the five spots: a record, or null for nobody. own: without the switch. While the man who was switched
    // is hurt or gone, everyone is back home.
    function lineup(move = saved()) {
      const men = hooks.team().filter((map) => MOVABLE.includes(homeOf(map)) && fit(map));
      const best = new Map(men.map((map) => [map, starsOf(map)]));
      const at = (job) => men.filter((map) => homeOf(map) === job).sort((a, b) => best.get(b) - best.get(a) || field(b, 'randnum') - field(a, 'randnum'));      // a tie goes to the higher number, as in the game
      const own = LINEUP.map(([, job, nth]) => at(job)[nth] || null), man = move && men.find((map) => idOf(map) === move.id);
      if (!man) return { start: own, own, moved: null };
      const start = own.map(() => null);
      start[move.at] = man;
      const sits = (map) => idOf(map) === move.sits;               // whose spot he took: he only plays if nobody else is left
      start.forEach((there, i) => {
        const left = at(LINEUP[i][1]).filter((map) => !start.includes(map));
        if (!there) start[i] = left.find((map) => !sits(map)) || left[0] || null;
      });
      return { start, own, moved: man };
    }
    const active = () => on('positions') && !!saved();
    const startersAt = (job) => {
      const { start, moved } = lineup();
      return moved !== null ? start.filter((man, i) => man !== null && LINEUP[i][1] === job) : null;
    };

    // While a player is being set up, the game asks who he is and how many tight ends there are.
    let setting = null;
    const starter = window[team.starter], count = window[teCount], original = window[setUp], tagAll = window[tag];
    window[team.starter] = function (self, other, job, nth) {
      const men = setting === self && MOVABLE.includes(Number(job)) && active() ? hooks.safe(() => startersAt(Number(job)), null) : null;
      if (!men) return starter.apply(this, arguments);
      const man = men[Number(nth) - 1];
      if (man === undefined) return NOBODY;
      if (homeOf(man) !== Number(job)) self[N.position] = homeOf(man);          // his ratings are worked out next, for his own position
      return man;
    };
    window[teCount] = function (self, other, job) {
      const men = setting === self && MOVABLE.includes(Number(job)) && active() ? hooks.safe(() => startersAt(Number(job)), null) : null;
      return men ? men.length : count.apply(this, arguments);
    };
    window[setUp] = function (self) {
      const spot = self[N.position], was = setting;
      setting = self[N.offense] === false ? null : self;
      try { return original.apply(this, arguments); } finally {
        setting = was;
        if (MOVABLE.includes(Number(spot)) && self[N.position] !== spot && self[N.offense] !== false) {
          self[N.position] = self[N.te_blocking] ? POS_BLOCKER : spot;
          const name = /^(.)\.(.)/.exec(self[N.pos_name] || '');
          if (name && N.pos_name3 && self[N.position] !== POS_RB) self[N.pos_name3] = name[0];         // the initials of a man on a route
        }
      }
    };

    // The game marks who sits. They lose morale for it, so it has to know who really plays.
    window[tag] = function () {
      const result = tagAll.apply(this, arguments);
      hooks.safe(() => {
        if (!active()) return;
        const { start, moved } = lineup();
        if (moved !== null) for (const map of hooks.team()) if (MOVABLE.includes(homeOf(map)) && fit(map)) window[hooks.set](map, 'backup', !start.includes(map));
      });
      return result;
    };
    const retag = () => { const game = hooks.game(); window[tag](game, game); };
    const keep = (move) => {
      const career = mod.careerNow();
      if (!career) return;
      mod.keepLineup(career, move);
      hooks.safe(retag);
    };
    // A starter can only leave his spot for another man's if someone at his own position can start for him.
    const spare = (map, own) => !own.includes(map) || movable().some((one) => homeOf(one) === homeOf(map) && fit(one) && !own.includes(one));
    const named = (map) => `${String(field(map, 'fname')).slice(0, 1)}.${field(map, 'lname')}`.toUpperCase();
    const movable = () => hooks.team().filter((map) => MOVABLE.includes(homeOf(map)));
    const number = (map) => { if (!(Number(field(map, 'randnum')) >= 0)) window[hooks.set](map, 'randnum', Math.floor(Math.random() * 1000)); };      // the game gives it to him on his first play
    // Benches whoever would start at his own position ahead of him, but nobody in kept. Says if he starts now.
    function clearWay(map, kept) {
      for (let n = 0; n < 8; n++) {
        const { start } = lineup();
        if (start.includes(map)) return true;
        const next = start.find((man, at) => man !== null && LINEUP[at][1] === homeOf(map) && !kept.includes(man));
        if (next === undefined || !mod.positions.bench(next, true)) break;
      }
      return lineup().start.includes(map);
    }
    mod.positions = {
      // For the screen: everyone who can move, and who has each spot. null with nobody to move.
      now() {
        try {
          if (!on('positions') || !movable().length) return null;
          const { start, own, moved } = lineup();
          return {
            moved,
            men: movable().sort((a, b) => homeOf(a) - homeOf(b) || starsOf(b) - starsOf(a)).map((map) => {
              const i = start.indexOf(map);
              return { id: map, name: named(map), home: POSITIONS[homeOf(map)], fit: fit(map), spare: spare(map, own), out: Number(field(map, 'condition')) < 0 ? 'INJURED' : Number(field(map, 'suspended')) ? 'SUSPENDED' : Number(field(map, 'resting')) ? 'BENCHED' : '', stars: starsOf(map) / 2, now: i < 0 ? '' : LINEUP[i][0], switched: i >= 0 && homeOf(map) !== LINEUP[i][1] };
            }),
            spots: start.map((map, i) => ({ label: LINEUP[i][0], id: map, who: map === null ? '' : named(map), home: map === null ? '' : POSITIONS[homeOf(map)] })),
          };
        } catch (e) { return null; }
      },
      // Puts a man at a spot of another position, in place of any switch before. Whoever had the spot sits.
      // Only one man is ever out of position. Dropped on the one who is, he takes over the switch, and the other goes back home.
      put(map, i) {
        const spot = LINEUP[i], sat = !!Number(field(map, 'resting'));
        if (!movable().includes(map) || !(fit(map) || ready(map)) || !spot || homeOf(map) === spot[1]) return false;
        const { own } = lineup(null);                                // while he is benched his own spot does without him already
        if (own[i] !== null && !spare(map, own)) return false;
        const { start, moved } = lineup(), there = start[i];         // the man on the card he was dropped on is the one who sits
        const sits = there !== null && there === moved ? saved().sits : null;                       // whoever sat for the last one still does
        if (sat) this.bench(map, false);
        for (const one of [map, there]) if (one !== null) number(one);
        keep({ id: idOf(map), at: i, sits: sits !== null ? sits : there === null || there === map ? '' : idOf(there) });
        return true;
      },
      // Two starters trade places, when one of them is the man out of position and only one will be afterwards: both have
      // the same position of their own, or both play the same one now. Nobody else moves.
      trade(map, i) {
        const { start, moved } = lineup(), from = start.indexOf(map), there = start[i];
        if (from < 0 || !there || there === map || (map !== moved && there !== moved)) return false;
        const { sits } = saved(), mate = map === moved ? there : map, out = start.indexOf(moved), other = start.indexOf(mate);
        if (LINEUP[out][1] === LINEUP[other][1]) { keep({ id: idOf(moved), at: other, sits }); return true; }
        if (homeOf(mate) !== homeOf(moved)) return false;
        number(mate);
        keep({ id: idOf(mate), at: out, sits });
        return clearWay(moved, start);
      },
      reset: () => keep(null),
      // Starts a man at his own position, in place of whoever has that spot, who is benched. So is anyone better who would come in for him.
      start(map, i) {
        const spot = LINEUP[i];
        if (!movable().includes(map) || !(fit(map) || ready(map)) || !spot || homeOf(map) !== spot[1]) return false;
        const first = lineup();
        if (first.start.includes(map) && first.moved !== map) return false;
        const theirs = first.start[i];
        if (first.moved === map || (theirs !== null && theirs === first.moved)) keep(null);
        const kept = first.start.filter((man, at) => man !== null && at !== i && man !== map);       // the other cards stay as they are
        if (theirs !== null && theirs !== first.moved && theirs !== map) this.bench(theirs, true);   // the man he was dropped on sits
        if (Number(field(map, 'resting'))) this.bench(map, false);
        return clearWay(map, kept);
      },
      // To the bench or off it, like BENCH on his page: a tired player (condition under 40) gains or loses 15 morale for it.
      bench(map, sit) {
        if (!movable().includes(map) || !!Number(field(map, 'resting')) === sit) return false;
        if (Number(field(map, 'condition')) < 40) window[hooks.set](map, 'attitude', clamp(Number(field(map, 'attitude')) + (sit ? 15 : -15), 1, 100));
        window[hooks.set](map, 'resting', sit);
        const move = saved();
        if (sit && move && move.id === idOf(map)) keep(null); else hooks.safe(retag);
        return true;
      },
      // The roster sorts its cards and grays out who sits only when it opens, so open it again.
      showRoster() {
        if (!hooks.sameRoom) return;
        const [go, page, now] = hooks.sameRoom;
        hooks.safe(() => window[go](window[page][now]()));
      },
    };

    // On the player cards of whoever is switched: the position he plays now in yellow, and his own small and white over his head.
    if (!hooks.sameRoom) console.warn('[brb] roster page not found: a switch shows the next time you open it');
    const S = mod.sprites && mod.sprites(), write = hooks.text && window[hooks.text], colour = hooks.setColour && window[hooks.setColour];
    if (!write || !colour) { console.warn('[brb] player cards not found: they only show his own position'); return; }
    const playsNow = (map) => {
      if (!active() || !MOVABLE.includes(homeOf(map))) return '';
      const i = lineup().start.indexOf(map);
      return i >= 0 && LINEUP[i][1] !== homeOf(map) ? LINEUP[i][0] : '';
    };
    window[hooks.text] = function (self, other, x, y, words) {
      const card = self && self[N.pmap] > 0 && self[N.sprite_width] === 64 && self[N.sprite_height] === 80 && y - self.y < 20 && words === POSITIONS[homeOf(self[N.pmap])];
      const now = card && hooks.safe(() => playsNow(self[N.pmap]), '');
      if (!now) return write.apply(this, arguments);
      const letters = [...`(${words})`];
      const wide = letters.reduce((sum, letter) => sum + TINY[letter][0].length + 1, -1);
      let left = Math.round(self.x + 33 - wide / 2);
      if (S) for (const letter of letters) {
        TINY[letter].forEach((row, down) => [...row].forEach((dot, across) => { if (dot === '1') S.fill(self, left + across, y - 5 + down, 1, 1, 0xffffff, 1); }));
        left += TINY[letter][0].length + 1;
      }
      colour(SWITCHED);
      try { return write.call(this, self, other, x, y, now); } finally { colour(0xffffff); }
    };
  }
  // The XP a player or coach earned is counted up on his page one point a frame: 1000 XP takes 17 seconds. This adds a
  // share of what is left each frame, so any amount takes about 2. Every level still stops for its upgrade.
  const COUNT_SHARE = 20;

  function installQuickLevels(N, hooks, team) {
    let key = '';
    for (const k of Object.keys(window)) {
      const fn = read(window, k), s = typeof fn === 'function' && fn.length === 2 ? source(fn) : '';
      const first = s.includes('"xp_gain"') && s.includes('"ui_XPLevel"') && s.includes(`.${N.target}`) && new RegExp(`^function[^{]*[\\s{]*[^;]*\\.${N.text} = (\\w+)\\(\\s*\\w+,\\s*\\w+\\s*\\);`).exec(s);
      if (first) { key = first[1]; break; }                        // both pages write your credits first, right before they count
    }
    if (!key || !hooks.set || !team.read) { console.warn('[brb] XP counter not found: it runs at its own speed'); return; }
    const credits = window[key], get = (map, name) => Number(window[team.read](map, name)) || 0;
    window[key] = function (self) {
      hooks.safe(() => {
        const map = self && self[N.pmap], target = self && Number(self[N.target]);
        if (!(map >= 0) || !(target > 0) || !['rm_profile_player', 'rm_profile_staff'].includes(window.__brb.roomName())) return;
        const left = get(map, 'xp_gain'), xp = get(map, 'xp'), more = Math.min(Math.ceil(left / COUNT_SHARE), left - 1, target - xp - 1);      // the last point, and the one for a level, are the game's
        if (!(more > 0)) return;
        window[hooks.set](map, 'xp_gain', left - more);
        window[hooks.set](map, 'xp', xp + more);
      });
      return credits.apply(this, arguments);
    };
  }

  // BETTER AWARDS. The game only gives awards to a team that won its division, and never in a career's first year. With this
  // on, OPOY, DPOY and ROTY only take the numbers, and an MVP without a division title takes ridiculous ones. It also adds
  // PRO BOWL, ALL PRO and MOST IMPROVED. The game gives its own awards first, and this only fills in what is missing.
  // PRO BOWL is the easiest, then the second ALL PRO team, then the first. 75 is where the game starts to call a season great, 90 incredible.
  const PRO_BOWL = 70, ALL_PRO_SECOND = 80, ALL_PRO = 90;
  // MOST IMPROVED: one player, and most years nobody. Both seasons count as if he played MIP_SEASON games, so an injury neither
  // helps nor hurts. He needs a full season, a rating this good, and one this much better than the season before. If he hardly
  // played then (fewer than MIP_GAMES, or fewer than MIP_USED throws, catches, runs or tackles a game), his numbers say little:
  // that season counts as at least MIP_IDLE, so he has to be great now.
  const MIP_JUMP = 45, MIP_NEEDS = 75, MIP_SEASON = 17, MIP_GAMES = 8, MIP_IDLE = 45, MIP_USED = { 1: 10 };       // by position, 1 for the others
  const MVP_NEEDS = 90, OPOY_NEEDS = 90, ROOKIE_NEEDS = 85, DPOY_NEEDS = 85, FULL_SEASON = 12;       // the game's own: more than 12 games
  const MVP_ALONE = { 1: 180, 2: 170, 3: 130, 4: 120 };            // by position. About 5000 yards and 40 touchdowns for a QB, 2000 and 20 for a back or receiver, 1500 and 15 for a tight end
  const FULL_YARDS = { 1: 3300, 2: 1750, 3: 1350, 4: 2100 };       // the game's own: worth 100 points

  function installBetterAwards(N, hooks, team) {
    const practice = (window.__brb && window.__brb.practice) || {};
    const give = hooks.awards && window[hooks.awards];
    const missing = ['awards', 'set', 'words', 'addNews', 'swap', 'shortName', 'jobName', 'leader', 'rookieAge'].filter((name) => !hooks[name]);
    if (missing.length || !team.read || typeof N.myconference !== 'string' || typeof N.mydivision !== 'string') { console.warn('[brb] BETTER AWARDS not available, not found:', missing.join(', ')); return; }
    const number = (map, key) => Number(window[team.read](map, key)) || 0;
    // How good a season was, by the game's own sums. s: how much he had of something.
    const rate = (job, s) => {
      const yards = s('yards') + 1.35 * s('rush_yards'), share = (full, most) => clamp(yards / full * 100, 1, most);
      if (job === 1) return Math.round(share(FULL_YARDS[1], 150) + s('touchdowns') - s('int') - s('sacks') / 2);
      if (FULL_YARDS[job]) return Math.round(share(FULL_YARDS[job], 150) - 5 * s('fumbles') + 1.25 * s('touchdowns'));
      if (job === 5) return Math.round(1.25 * s('tackles'));
      if (job === 10) return Math.round((share(4000, 100) + (s('attempts') ? s('complete') / s('attempts') * 100 : 0)) / 2);
      return Math.round(s('tackles') / 2 + 3 * (s('int') + s('sacks') + s('fumbles')));
    };
    const rateNow = (man) => rate(man.job, (key) => number(man.map, `season_${key}`));
    // How much better he got, 0 if it is not enough to look at.
    const jump = (man) => {
      const last = window.__brb.seasonBefore && window.__brb.seasonBefore(man.map), games = number(man.map, 'season_games');
      if (!last || games <= FULL_SEASON) return 0;
      const had = { ...last.stats, touchdowns: last.stats.touchdowns + last.stats.rush_touchdowns };      // as this season's are, see installSeasonRushing
      const now = rate(man.job, (key) => number(man.map, `season_${key}`) * MIP_SEASON / games);
      const used = had.attempts + had.rush_attempts + had.tackles, idle = last.games < MIP_GAMES || used < last.games * (MIP_USED[man.job] || 1);
      const before = last.games ? rate(man.job, (key) => had[key] * MIP_SEASON / last.games) : 0;
      return now < MIP_NEEDS ? 0 : now - (idle ? Math.max(before, MIP_IDLE) : before);
    };
    const AWARD_KEYS = ['mvp', 'opoy', 'dpoy', 'roty'];
    window[hooks.awards] = function (self, other) {
      const men = on('awards') && !practice.active ? hooks.safe(() => hooks.team().map((map) => ({ map, job: number(map, 'position'), had: AWARD_KEYS.map((key) => number(map, key)) })), null) : null;
      const result = give.apply(this, arguments);
      if (men) hooks.safe(() => fillIn(self, other, men));
      return result;
    };
    function fillIn(self, other, men) {
      const game = hooks.game(), call = (name, ...args) => window[hooks[name]](self, other, ...args);
      const add = (man, key) => window[hooks.set](man.map, key, number(man.map, key) + 1);
      const winner = {};
      for (const man of men) AWARD_KEYS.forEach((key, i) => { if (number(man.map, key) > man.had[i]) winner[key] = man; });
      const full = men.filter((man) => number(man.map, 'season_games') > FULL_SEASON);
      for (const man of full) man.rating = rateNow(man);
      const best = (list, needs) => list.filter((man) => man.rating >= needs(man)).sort((a, b) => b.rating - a.rating)[0];
      const hand = (key, list, needs) => {
        const man = winner[key] ? null : best(list, needs);
        if (!man) return;
        winner[key] = man;
        add(man, key);
        const line = window[hooks.swap](call('words', `news_${key}`), '$playername', call('shortName', man.map, false));
        call('addNews', window[hooks.swap](line, '$position', call('jobName', man.job)));
      };
      const titled = window[hooks.leader](self, other, game[N.myconference], game[N.mydivision]) === game[N.myteam], young = call('rookieAge');
      const offense = full.filter((man) => FULL_YARDS[man.job]);
      hand('roty', full.filter((man) => number(man.map, 'age') === young && (FULL_YARDS[man.job] || man.job === 10)), () => ROOKIE_NEEDS);
      const others = offense.filter((man) => man !== winner.roty);
      hand('mvp', others, (man) => (titled ? MVP_NEEDS : MVP_ALONE[man.job]));
      hand('opoy', others.filter((man) => man.job !== 1 && man !== winner.mvp), () => OPOY_NEEDS);
      hand('dpoy', full.filter((man) => man.job >= 6 && man.job <= 9), () => DPOY_NEEDS);
      // An ALL PRO is always in the PRO BOWL too, but only on one of the two teams.
      for (const [key, title, needs, under] of [['pro_bowl', 'PRO BOWL', PRO_BOWL, Infinity], ['all_pro', 'ALL PRO FIRST TEAM', ALL_PRO, Infinity], ['all_pro2', 'ALL PRO SECOND TEAM', ALL_PRO_SECOND, ALL_PRO]]) {
        const named = full.filter((man) => man.rating >= needs && man.rating < under).sort((a, b) => b.rating - a.rating);
        for (const man of named) add(man, key);
        if (named.length) call('addNews', `${title}: ${named.map((man) => call('shortName', man.map, true)).join(', ')}`);
      }
      const [improved] = men.map((man) => ({ man, by: jump(man) })).filter(({ by }) => by >= MIP_JUMP).sort((a, b) => b.by - a.by);
      if (improved) {
        add(improved.man, 'mip');
        call('addNews', `MOST IMPROVED PLAYER: ${call('shortName', improved.man.map, true)}`);
      }
    }
  }
  // The game's camera can't show a very long throw. While one is being aimed, and while it is in the
  // air, slide the view downfield (and widen it a little: any more shows blank space above the field).
  const MAX_ZOOM = 1.06;
  const AHEAD = 0.6;       // share of the view's width that is normally downfield of the QB
  const MAX_SLIDE = 0.3;   // share of the width the view can slide before the QB leaves the screen
  const DIME_ZOOM = 1.5, FAR_EDGE = 0.045, NEAR_EDGE = 0.035;   // with the DIME badge both the landing spot and the QB have to be in view, this far from the sides
  function installCamera({ N, lookupKey, controllerId }) {
    let names = null;
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      if (!s.includes('"op_zoom"')) continue;
      const size = /(\w+)\(\s*[\w.]+\[[^\]]*\]\s*,\s*\w+\(960,/.exec(s);
      const getX = /(\w+)\(\s*[\w.]+\[[^\]]*\]\s*\)\s*,/.exec(s);
      const setPos = [...s.matchAll(/(\w+)\(\s*[\w.]+\[[^\]]*\]\s*,\s*\w+\s*,\s*\w+\s*\)/g)].pop();
      if (size && getX && setPos) { names = { size: size[1], getX: getX[1], setPos: setPos[1] }; break; }
    }
    if (!names || Object.values(names).some((n) => typeof read(window, n) !== 'function')) {
      console.warn('[brb] camera not found, long throws keep the normal view');
      return;
    }
    const view = { x: 0, y: 0, w: 480, h: 270, frame: 0 };      // what the camera shows, for signs over players. frame: goes up by one each frame
    let zoom = 1, slide = 0, targetZoom = 1, targetSlide = 0, applied = 0, camera = null, dir = 1, gameX = 0;
    const real = { size: window[names.size], getX: window[names.getX], setPos: window[names.setPos] };

    // Called once per frame by the match camera, before it reads and moves the view.
    window[names.size] = function (cam, w, h) {
      view.frame++;
      try {
        const inst = (id) => window[lookupKey](null, null, id);
        const ball = window.global[N.master_ball] > 0 ? inst(window.global[N.master_ball]) : null;
        const state = ball ? ball[N.state] : -1;
        if (state === BALL_WITH_QB && ball[N.holder] > 0 && on('longThrow')) {
          const need = carry((ball[N.dragdist] || 0) * inst(ball[N.holder])[N.my_throw_power]) + 30;
          const spot = window.__brb.dime && window.__brb.dime();
          dir = inst(controllerId)[N.drivedir];
          if (spot) {
            // Widening the view adds room on its right, whichever way the offense goes, so work out where its left side has to be.
            const qbX = inst(ball[N.holder]).x;
            targetZoom = clamp(Math.abs(spot.x - qbX) / (w * (1 - FAR_EDGE - NEAR_EDGE)), 1, DIME_ZOOM);
            const wide = w * targetZoom;
            const left = dir > 0 ? Math.min(spot.x - wide * (1 - FAR_EDGE), qbX - wide * NEAR_EDGE) : Math.max(spot.x - wide * FAR_EDGE, qbX - wide * (1 - NEAR_EDGE));
            targetSlide = Math.max(0, (left - gameX) * dir);
          } else {
            targetZoom = clamp(need / (w * (AHEAD + MAX_SLIDE)), 1, MAX_ZOOM);
            targetSlide = clamp(need - w * targetZoom * AHEAD, 0, w * targetZoom * MAX_SLIDE);
          }
        } else if (state !== BALL_IN_AIR) { targetZoom = 1; targetSlide = 0; }   // ball in the air: keep the view
        // Slow on purpose: a glide, not a jump. Quicker with the DIME badge, whose circle is no use off the screen.
        const ease = state === BALL_WITH_QB && targetSlide > slide && window.__brb.dime && window.__brb.dime() ? 0.07 : 0.025;
        zoom += (targetZoom - zoom) * ease;
        slide += (targetSlide - slide) * ease;
        camera = cam;
        if (window.__brb) { view.w = w * zoom; view.h = h * zoom; window.__brb.view = view; }
        if (Math.abs(zoom - 1) > 0.005) return real.size.call(this, cam, w * zoom, h * zoom);
      } catch (e) { targetZoom = 1; targetSlide = 0; }
      return real.size.apply(this, arguments);
    };
    // The game eases the view from where it was, so hide the slide from it and add it back on the way out.
    window[names.getX] = function (cam) {
      const x = real.getX.apply(this, arguments);
      return cam === camera ? x - applied : x;
    };
    window[names.setPos] = function (cam, x, y) {
      if (cam !== camera) return real.setPos.apply(this, arguments);
      gameX = x;
      const shown = Math.abs(slide) > 0.5 ? Math.max(0, x + slide * dir) : x;
      applied = shown - x;
      view.x = shown;
      view.y = y;
      return real.setPos.call(this, cam, shown, y);
    };
    installStands();
    console.log('[brb] long-throw camera installed');
  }

  // Above the crowd the game has nothing, which left a black block when the camera pulls back for a very long throw.
  // Stack more rows of the same crowd up there, getting darker toward the top.
  const TIER = 64, TIERS = 5;                 // px one more copy of the crowd adds, and the most copies
  const DARK_FROM = 10, DARK_TO = 250, DARKEST = 0.92, BAND = 8;   // px above the crowd where it starts and ends getting dark, in steps this tall
  function installStands() {
    const S = window.__brb && window.__brb.sprites && window.__brb.sprites();
    if (!S) { console.warn('[brb] stands not found, long throws show black above the crowd'); return; }
    const draw = window[S.draw], known = new Map();
    let rows = 0;                               // copies drawn since the last shading
    const isCrowd = (sprite) => {
      if (!known.has(sprite)) try { const [w, h] = S.size(sprite); known.set(sprite, w === 1300 && h === 33); } catch (e) { return false; }   // not loaded yet
      return known.get(sprite);
    };
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      const view = window.__brb.view;
      if (y === 0 && x === 0 && sx === 2 && view && view.y < -1 && isCrowd(sprite)) {
        try {
          // The game is in the middle of colouring the shirts, so these get the team's colours too. Top row first: each covers the ledge of the one behind it.
          const tiers = rows = Math.min(TIERS, Math.ceil(-view.y / TIER));
          for (let i = tiers; i > 0; i--) {
            const left = -i * 208;            // or the same fan sits in the same column all the way up
            draw.call(this, self, sprite, frame, left, -i * TIER, sx, sy, angle, colour, alpha);
            draw.call(this, self, sprite, frame, left + 2600, -i * TIER, sx, sy, angle, colour, alpha);
          }
          window.__brb.stands = true;           // the plain black cover (src/menu/74-badges.js) can go
        } catch (e) { known.set(sprite, false); rows = 0; window.__brb.stands = false; console.warn('[brb] could not draw the stands', e); }
      }
      return draw.apply(this, arguments);
    };
    // The shirt colouring can't draw anything see-through, so the shading waits until the game is done with the field.
    // Found by its code: it draws one of three crowd pictures at 0, 0. (The pictures themselves aren't loaded yet here.)
    const crowd = (frame, sprite) => `\\b${S.draw.replace(/\$/g, '\\$')}\\(\\s*\\w+,\\s*${sprite},\\s*${frame},\\s*0,\\s*0,\\s*2,\\s*2,`;
    const call = new RegExp(`${crowd(0, '\\w+')}[^]*${crowd(2, '\\w+')}`);
    for (const k of Object.keys(window)) {
      const field = read(window, k), found = typeof field === 'function' && call.test(source(field));
      if (!found) continue;
      window[k] = function (self) {
        const result = field.apply(this, arguments);
        if (rows) try {
          const view = window.__brb.view;
          for (let up = DARK_FROM; up < rows * TIER; up += BAND) {
            S.fill(self, view.x - 20, -up - BAND, view.w + 40, BAND, 0, clamp((up - DARK_FROM) / (DARK_TO - DARK_FROM), 0, 1) * DARKEST);
          }
        } catch (e) { console.warn('[brb] could not shade the stands', e); }
        rows = 0;
        return result;
      };
      return;
    }
    console.warn('[brb] field drawing not found, the extra stands are not shaded');
  }

  // The phone game's instant replay is still in the web game: it records every player, plays it back, and can be
  // dragged or skipped. Three "is this a browser" checks turn it off, so answer no during just those calls.
  const BIG_GAIN = 20;           // yards a play has to beat for a dynamic replay
  const BALL_DOWN = [4, 8];      // ball states: tackled or out of bounds
  const BY_BUTTONS = [162, 32, 74];      // left of this and between these: around FAVORITE and NEXT. A tap that just misses them doesn't skip the replay
  const TAP_SLOP = 6;            // a press that moves less than this is a tap
  const PLAYING = 2, REPLAYING = 3;   // what the match is doing
  function installReplay(N, inst, controllerId, hooks, team) {
    const find = (n, ...parts) => Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === n && parts.every((part) => source(fn).includes(part));
    });
    const need = ['browser', 'my_replay', 'replay_frame', 'replay_do', 'replay_drag_x', 'state', 'master_ball', 'x_scrim', 'drivedir', 'xdead', 'down', 'kicking'];
    const start = find(3, '"s_start_replay"'), end = find(2, '"s_end_replay"');
    const show = N.my_replay && find(2, `.${N.my_replay}`, `.${N.replay_frame}`, `.${N.browser}`);
    const record = N.my_replay && find(2, `.${N.my_replay}`, `.${N.browser}`, '300');
    const options = find(2, 'is not a valid map reference'), list = find(2, '(ds_list_find_value)');
    const count = show && (new RegExp(`= (\\w+)\\(\\s*\\w+\\.${N.my_replay}\\s*\\)`).exec(source(window[show])) || [])[1];   // the length of a list
    const lost = need.find((name) => typeof N[name] !== 'string');
    if (lost || !start || !end || !show || !record || !options || !list || !count) { console.warn('[brb] replays not found', lost || ''); return; }
    const mode = () => (window.__brb && window.__brb.replays ? window.__brb.replays() : 0);
    const world = window.global;
    const as = (browser, key) => {
      const original = window[key];
      return function () {
        const was = world[N.browser];
        world[N.browser] = browser;
        try { return original.apply(this, arguments); } finally { world[N.browser] = was; }
      };
    };
    // Dynamic: the game flags touchdowns, turnovers, and long or off-the-post kicks itself. Its own mark for gains is
    // 15 yards on a run and 25 on a pass, so measure those here.
    function big(reason) {
      if (reason === 1) return true;               // a touchdown or a good 2 point conversion
      const ball = inst(world[N.master_ball]), match = inst(controllerId);
      if (reason === 0 && !isReturn(match) && BALL_DOWN.includes(Number(ball[N.state]))) {
        return (ball[N.xdead] - match[N.x_scrim]) * match[N.drivedir] / 20 > BIG_GAIN;
      }
      return !!world[N.replay_do];
    }
    const isReturn = (match) => Number(match[N.down]) === 99 || Number(match[N.kicking]) === 3;
    const on = as(false, start), off = window[start], shown = as(false, show), rec = as(false, record), over = as(true, end);
    const skipShow = window[show], skipRecord = window[record];
    // The mod draws the QB's running legs itself, so record him the way he looks, with his throwing arm on the side.
    const ARM = 'brbArm', REACH = 'brbReach', FLYING = 'brbFlying', SIGNS = 'brbSigns', NOTE = 'brbNote', arms = new Map(), reaches = new Map();
    let recorded = 0, ending = false, why = 0;
    const finish = () => { const match = inst(controllerId); window[end](match, match); };
    window[record] = function (self) {
      if (!mode()) return skipRecord.apply(this, arguments);
      recorded++;
      if (self === inst(world[N.master_ball])) {               // what the weather draws on the ball, and the signs that came up
        const result = rec.apply(this, arguments), frame = window[list](self[N.my_replay], window[count](self[N.my_replay]) - 1);
        if (frame) { frame[FLYING] = Number(self[N.state]) === BALL_IN_AIR ? 'flying' : self[N.holder] > 0 ? 'held' : ''; if (signs.length) frame[SIGNS] = signs.splice(0); if (story) frame[NOTE] = hooks.safe(() => story.note(self)); }
        return result;
      }
      if (story) hooks.safe(() => story.seen(self));
      const mod = window.__brb, pose = mod.poseOf && mod.poseOf(self), reach = mod.reachOf && mod.reachOf(self);
      if (!pose && !reach) return rec.apply(this, arguments);
      const result = pose ? mod.posed(self, pose, () => rec.apply(this, arguments)) : rec.apply(this, arguments);
      const frame = window[list](self[N.my_replay], window[count](self[N.my_replay]) - 1);
      if (frame && pose && pose.wind) frame[ARM] = pose.wind;
      if (frame && reach) frame[REACH] = reach;              // a one handed catch
      return result;
    };
    // Signs over players come back at the same moment of the replay. Dragging back shows them again.
    const pop = window.__brb && window.__brb.pop;
    let signs = [], seen = -1, ballIs = '';
    if (pop) window.__brb.pop = (...sign) => { if (mode() && !playing()) signs.push(sign); return pop(...sign); };
    function followBall(ball, frame) {
      const at = Math.trunc(world[N.replay_frame]);
      ballIs = (frame && frame[FLYING]) || '';
      if (at < seen) seen = at - 1;
      for (let i = seen + 1; pop && i <= at; i++) { const f = window[list](ball[N.my_replay], i); if (f && f[SIGNS]) f[SIGNS].forEach((sign) => pop(...sign)); }
      seen = at;
    }
    window[show] = function (self) {
      if (!mode() && !playing()) return skipShow.apply(this, arguments);
      // It plays over and over until you tap or press NEXT, so there is time to save it.
      if (!ending && playing() && world[N.replay_frame] >= window[count](self[N.my_replay]) && window[count](self[N.my_replay]) > 0) {
        ending = true;
        setTimeout(() => {                                                   // not halfway through a frame
          const mod = window.__brb;
          if (playing()) {
            if (saving()) mod.replayOver();
            world[N.replay_frame] = 0;
          }
          ending = false;
        }, 0);
      }
      // Playback asks for frames like 12.75. Phones cut that to 12, but browsers round it to 13, which makes players
      // jitter and crashes on the first and last frames.
      const get = window[list];
      window[list] = (id, index) => get(id, Math.trunc(index));
      try {
        const now = window[count](self[N.my_replay]) > 0 && window[list](self[N.my_replay], world[N.replay_frame]);
        reaches.set(self, now && now[REACH]);
        const result = shown.apply(this, arguments);
        const frame = window[count](self[N.my_replay]) > 0 && window[list](self[N.my_replay], world[N.replay_frame]);
        arms.set(self, frame && frame[ARM]);
        if (self === inst(world[N.master_ball])) { followBall(self, frame); if (story) story.shown(); }
        return result;
      } finally { window[list] = get; }
    };
    const playing = () => { try { return Number(inst(controllerId)[N.state]) === REPLAYING; } catch (e) { return false; } };
    if (window.__brb) window.__brb.replaying = () => (playing() ? arms : null);
    if (window.__brb) window.__brb.replayedBall = () => ballIs;
    if (window.__brb) window.__brb.replayedReach = (self) => reaches.get(self);
    window[end] = function () {                    // it sets up the next play, which should see a browser again
      if (saving()) return undefined;                 // no skipping while a highlight is saved
      return over.apply(this, arguments);
    };
    // What was written down with every moment. get: the game's own list, also while playback has it changed.
    const get = window[list], moments = () => inst(world[N.master_ball])[N.my_replay];
    const story = window.__brb ? installStory(N, inst, controllerId, hooks, team, {
      at: (i) => { const id = moments(), n = window[count](id), frame = n > 0 && get(id, Math.min(n - 1, Math.max(0, Math.trunc(i)))); return frame && frame[NOTE]; },
      all: () => { const id = moments(), out = []; for (let i = 0; i < window[count](id); i++) { const frame = get(id, i); out.push({ x: Number(frame[0]), note: frame[NOTE] }); } return out; },
    }) : null;
    const scoring = window.__brb && installHighlights(N, inst, controllerId, {
      story,
      lookUp: (map, key) => window[options](map, key),
      length: () => window[count](inst(world[N.master_ball])[N.my_replay]),
      reason: () => why,
      finish: () => { if (playing()) finish(); },
    });
    window[start] = function (self, other, reason) {
      if (story) hooks.safe(() => story.over(scoring(Number(reason))));
      let play = false;
      try { play = mode() === 2 || (mode() === 1 && big(Number(reason))); } catch (e) { console.warn('[brb] replay skipped', e); }
      if (!recorded) play = false;                 // nothing to show: the replay would sit still forever
      recorded = 0;
      arms.clear();
      signs = [];
      seen = -1;
      if (play && window.__brb && window.__brb.clearSigns) window.__brb.clearSigns();      // the ones still up belong to the end of the play
      reaches.clear();
      if (!play) return off.apply(this, arguments);
      why = Number(reason);
      const lookUp = window[options];              // the game asks for its own setting here: say "every play"
      window[options] = (map, key) => (key === 'op_replays' ? 2 : lookUp(map, key));
      try { return on.apply(this, arguments); } finally { window[options] = lookUp; }
    };
    // On phones a tap skips the replay and a sideways drag rewinds or speeds it up. Browsers never send the game those
    // gestures, so pass them on. The game reads the drag in its own pixels, 480 across. The mod's buttons are canvases too.
    let press = null;
    const saving = () => !!(window.__brb && window.__brb.filming && window.__brb.filming());      // it runs at normal speed then
    window.addEventListener('pointerdown', (e) => {
      press = playing() && e.target === document.querySelector('canvas') && e.isPrimary ? { x: e.clientX, y: e.clientY, at: performance.now(), dragged: false, wide: e.target.getBoundingClientRect().width } : null;
    }, true);
    window.addEventListener('pointermove', (e) => {
      if (!press || !e.isPrimary) return;
      const dx = (e.clientX - press.x) * 480 / press.wide;
      if (Math.abs(dx) > TAP_SLOP) press.dragged = true;
      if (playing()) world[N.replay_drag_x] = saving() ? 0 : dx;
    }, true);
    const release = (e) => {
      if (!press || !e.isPrimary) return;
      const tap = e.type === 'pointerup' && !press.dragged && performance.now() - press.at < 400;
      const { x, y, wide } = press;
      press = null;
      world[N.replay_drag_x] = 0;
      const frame = document.querySelector('canvas').getBoundingClientRect(), at = [(x - frame.left) * 480 / wide, (y - frame.top) * 480 / wide];
      if (tap && playing() && !(at[0] < BY_BUTTONS[0] && at[1] > BY_BUTTONS[1] && at[1] < BY_BUTTONS[2])) finish();
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    console.log('[brb] replays installed');
  }

  // What the menu needs to keep a replay as a highlight: what happened, in which game, and a way back to its first frame.
  const GOALS = [300, 2300];                          // px: where the goal lines are
  const BALL_SAYS = { 7: 'INCOMPLETE', 11: 'SACK' };
  function installHighlights(N, inst, controllerId, replay) {
    const mod = window.__brb, world = window.global;
    // A playoff week in the game's own words, 'NFC WILD CARD 1', without the conference and the number. '' in the season.
    const weekName = Object.keys(window).find((k) => { const fn = read(window, k); return typeof fn === 'function' && fn.length === 3 && source(fn).includes('"ui_Week"') && source(fn).includes('"ui_SuperBowl"'); });
    const roundOf = (game) => {
      if (Number(game[N.week]) <= Number(game[N.last_week_regular])) return '';
      const name = weekName ? String(window[weekName](game, game, 0)).toUpperCase().replace(/^[AN]FC /, '').replace(/ \d$/, '').replace(/^CHAMPION$/, 'CHAMPIONSHIP') : '';
      return name || 'PLAYOFFS';
    };
    const outcome = (match, ball, reason) => {
      const ownDown = Number(match[N.down]) < 6, direction = Number(match[N.drivedir]);
      const yards = (to) => Math.round((to - match[N.x_scrim]) * direction / 20);
      if (reason === 1) return Number(match[N.down]) === 99 || Number(match[N.kicking]) === 3 ? ['RETURN TD', 6] : ownDown ? [`${yards(GOALS[direction > 0 ? 1 : 0])} YD TOUCHDOWN`, 6] : ['2 POINTS', 2];
      if (reason === 6) return Number(match[N.kicking]) === 1 ? ['FIELD GOAL', 3] : ['EXTRA POINT', 1];
      if (reason === 7) return ['MISSED KICK', 0];
      if (reason === 3 || reason === 4) return ['TURNOVER', 0];
      if (BALL_SAYS[ball[N.state]]) return [BALL_SAYS[ball[N.state]], 0];
      if (reason !== 0 || !ownDown) return ['BIG PLAY', 0];
      const gained = yards(ball[N.xdead]);
      return [gained >= 0 ? `${gained} YD GAIN` : `${-gained} YD LOSS`, 0];
    };
    // The score before and after it, [you, them]: the game adds the points after the replay. null in practice, where it means nothing.
    const scoring = (reason) => {
      if (mod.practice.active) return null;
      const match = inst(controllerId), us = Number(match[N.human_team]), side = Number(match[N.possession]), [label, points] = outcome(match, inst(world[N.master_ball]), reason);
      const before = [us, 1 - us].map((one) => Number(match[N.team_score][one])), after = [before[0] + (us === side ? points : 0), before[1] + (us === side ? 0 : points)];
      return { label, points, side, before, after, quarter: Number(match[N.quarter]) };
    };
    mod.replayAbout = () => {
      const match = inst(controllerId), us = Number(match[N.human_team]), game = mod.gameNow(), told = scoring(replay.reason());
      const about = { career: mod.careerNow(), year: Number(game[N.year]), week: Number(game[N.week]), ...replay.story.about() };
      if (!told) return { ...about, practice: true, label: outcome(match, inst(world[N.master_ball]), replay.reason())[0], score: '' };
      const { label, points, before, after, quarter } = told, left = Math.max(0, Number(match[N.minutes]) * 60 + Number(match[N.seconds]));
      const time = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
      return {
        ...about, round: roundOf(game), them: String(replay.lookUp(match[N.team][1 - us], 'tla')), label,
        before: before.join('-'), score: after.join('-'), points, quarter, left: time, clock: `${quarter > 4 ? 'OT' : `Q${quarter}`} ${time}`,
      };
    };
    mod.endReplay = replay.finish;
    mod.replayAt = () => Number(world[N.replay_frame]);
    mod.seekReplay = (frame) => { world[N.replay_frame] = frame; };
    mod.replayLength = replay.length;
    mod.replayShare = () => world[N.replay_frame] / replay.length();
    return scoring;
  }
  // The story of a play: who made it, what it did to the game, and the scoreboard while it plays again.
  // The game leaves its scoreboard out of replays, so a highlight had no score, clock or names. Every recorded moment keeps
  // the clock and who has the ball, and during a replay the game's own scoreboard is drawn from that.
  const PAST_GOAL = [300, 2300], POSTS = [100, 2500];           // px: where a touchdown and a kick count
  const LATE_SCORE = 12;               // moments before the end the score changes, if the ball was never seen crossing
  const CLUTCH_QUARTER = 4, KICKER = 10;
  const BOARD = 14, BUTTONS = 140;     // px the replay's R moves down, and over from the left
  const TOP = 40;                      // px: the game's own words below this are the level's name, which a replay does show

  // What these points did to the game late in it. before and after: [you, them].
  function bigPlay(quarter, before, after) {
    const was = before[0] - before[1], is = after[0] - after[1];
    if (quarter < CLUTCH_QUARTER || after[0] === before[0]) return '';
    return was < 0 && is === 0 ? 'tying' : was <= 0 && is > 0 ? 'ahead' : '';
  }

  // Follows the score through a game, to tell a game winner once it is over. mark(plays, what) is told about earlier plays.
  function followLead(mark) {
    let leader = null, touchdown = null, last = null;
    // The point after is often what ties or wins it, but the touchdown is the play to remember.
    const settle = (lead) => {
      const td = touchdown;
      touchdown = null;
      if (!td || ![1, 2].includes(lead - td.lead)) return;
      const big = td.lead <= 0 && lead > 0 ? 'ahead' : td.lead < 0 && lead === 0 ? 'tying' : '';
      if (big && td.quarter >= CLUTCH_QUARTER) mark([td.play], big);
      if (big === 'ahead') leader = { plays: [td.play], quarter: td.quarter };
    };
    return {
      // points: what the play scored, for either team. Returns what it did to the game.
      play({ play, quarter, before, after }) {
        const was = before[0] - before[1], is = after[0] - after[1], points = after[0] - before[0];
        if (last && quarter < last.quarter) leader = touchdown = null;                         // another game
        const td = touchdown, conversion = td && (points === 1 || points === 2);
        settle(conversion ? is : was);
        if (was <= 0 && !conversion) leader = null;
        if (is <= 0) leader = null;
        else if (was <= 0) leader = { plays: conversion ? [td.play, play] : [play], quarter };
        if (points === 6) touchdown = { play, quarter, lead: is };
        last = { quarter, lead: is };
        return bigPlay(quarter, before, after);
      },
      over(lead) {
        const now = Number.isFinite(lead) ? lead : last ? last.lead : 0;
        settle(now);
        if (now > 0 && leader && leader.quarter >= CLUTCH_QUARTER) mark(leader.plays, 'winner');
        leader = touchdown = last = null;
      },
    };
  }

  // Which moment of the recording the score changes at. moments: [{ x, held }], way: 1 to the right, -1 to the left.
  function scoredAt(moments, way, points) {
    const kick = points === 1 || points === 3, line = (kick ? POSTS : PAST_GOAL)[way > 0 ? 1 : 0];
    const at = moments.findIndex((m) => (m.x - line) * way >= 0 && (kick || m.held));
    return at >= 0 ? at : Math.max(0, moments.length - LATE_SCORE);
  }

  // Who made the play: [passer, catcher], or [runner]. For every moment { id, mine, air }: who had the ball, null for nobody,
  // and whether it was in the air. A handoff also leaves his hands, but not through the air.
  function madeBy(moments) {
    const thrown = moments.findIndex((m, i) => m.air && moments.slice(0, i).some((one) => one.id !== null));
    const lastOf = (some) => some.filter((m) => m.id !== null).pop(), held = thrown < 0 ? [lastOf(moments)] : [lastOf(moments.slice(0, thrown)), lastOf(moments.slice(thrown))];
    return [...new Set(held.filter((m) => m && m.mine).map((m) => m.id))];
  }

  // moments: what note() returned at one moment of the recording, or at all of them with the ball's x.
  function installStory(N, inst, controllerId, hooks, team, moments) {
    const mod = window.__brb, world = window.global, marks = {};
    const match = () => inst(controllerId), ball = () => inst(world[N.master_ball]);
    const field = (map, key) => window[team.read](map, key);
    const readable = !!team.read && typeof N.pmap === 'string';
    if (!readable) console.warn('[brb] player names not found: highlights have none');
    const mark = (plays, what) => {
      for (const play of plays) marks[play] = what;
      if (mod.playMarked) mod.playMarked(plays, what);
    };
    const lead = followLead(mark);
    const held = (holder) => holder > 0 || (!!holder && typeof holder === 'object');      // the newest builds keep a reference here
    let kicker = null, play = 0, big = '', change = null, showing = false, shownAt = -1000;       // shownAt: when a replay last moved. Every page writes words, and asking for a match where there is none throws
    mod.playMark = (id) => marks[id] || '';

    const over = hooks.gameOver && window[hooks.gameOver];
    if (over) window[hooks.gameOver] = function () {
      hooks.safe(() => {
        const now = hooks.match(), us = now ? Number(now[N.human_team]) : 0;
        if (!mod.practice.active) lead.over(now ? Number(now[N.team_score][us]) - Number(now[N.team_score][1 - us]) : NaN);
      });
      return over.apply(this, arguments);
    };

    // The game's own scoreboard, drawn right after the one line of words a replay has.
    const board = Object.keys(window).find((k) => { const fn = read(window, k); return typeof fn === 'function' && fn.length === 2 && source(fn).includes('"quarter_"') && source(fn).includes('"tla"') && source(fn).includes(`.${N.pos_name}`); });
    const write = hooks.text && window[hooks.text];
    if (!board || !write || !N.timeouts) console.warn('[brb] scoreboard not found: replays have none');
    else window[hooks.text] = function (self, other, x, y) {
      const result = write.apply(this, arguments);
      if (!showing && y > TOP && performance.now() - shownAt < 250) hooks.safe(() => { if (self === match() && mod.replaying()) drawBoard(self); });
      return result;
    };
    // The big R of a replay sits where the scoreboard is: put it under there, and on the left also past the mod's buttons.
    const markKey = board && Object.keys(window).map((k) => { const fn = read(window, k), s = typeof fn === 'function' ? source(fn) : ''; return s.length < 9000 && (/(\w+)\(\w+,\s*\w+,[^"]{0,120}"R",\s*\(?-1\)?,/.exec(s) || [])[1]; }).find(Boolean);
    const drawMark = markKey && window[markKey];
    if (drawMark) window[markKey] = function (self, other, x, y, words, ...rest) {
      const moved = words === 'R' && performance.now() - shownAt < 250;
      return moved ? drawMark.call(this, self, other, x < 100 ? x + BUTTONS : x, y + BOARD, words, ...rest) : drawMark.apply(this, arguments);
    };
    function drawBoard(now) {
      const all = moments.at(world[N.replay_frame]), carrier = ball();
      if (!all) return;
      const [quarter, minutes, seconds, holder] = all, score = now[N.team_score], was = [score[0], score[1]];
      const kept = [N.quarter, N.minutes, N.seconds].map((key) => [key, now[key]]), had = carrier[N.holder];
      showing = true;
      try {
        now[N.quarter] = quarter;
        now[N.minutes] = minutes;
        now[N.seconds] = seconds;
        carrier[N.holder] = holder;
        if (change && world[N.replay_frame] >= change.at) score[change.team] = was[change.team] + change.points;
        window[board](now, now);
      } finally {
        for (const [key, value] of kept) now[key] = value;
        carrier[N.holder] = had;
        score[0] = was[0];
        score[1] = was[1];
        showing = false;
      }
    }

    const personOf = (p) => {
      const map = p[N.pmap], [first, last] = ['fname', 'lname'].map((key) => String(field(map, key)).toUpperCase());
      return { id: ['randnum', 'position', 'skin'].map((key) => field(map, key)).join('|'), first, last, name: `${first[0] || ''}.${last}` };
    };
    return {
      seen(p) { if (readable && p !== kicker && hooks.mine(p) && Number(field(p[N.pmap], 'position')) === KICKER) kicker = p; },
      shown() { shownAt = performance.now(); },
      note(self) {
        const now = match();
        return [now[N.quarter], now[N.minutes], now[N.seconds], held(self[N.holder]) ? self[N.holder] : NOBODY, Number(self[N.state]) === BALL_IN_AIR];
      },
      // A play is over: { quarter, before, after, points, side }, the side that gets the points. null in practice.
      over(told) {
        play = Date.now();
        big = told ? lead.play({ play, ...told }) : '';
        const seen = moments.all();
        change = told && told.points ? { team: told.side, points: told.points, at: scoredAt(seen.map(({ x, note }) => ({ x, held: !!note && note[3] !== NOBODY })), Number(match()[N.drivedir]), told.points) } : null;
      },
      // For the highlight: who did it, and what it meant.
      about() {
        const kick = Number(match()[N.kicking]), yours = (id) => { const p = inst(id); return !!p && !!hooks.mine(p); };
        const told = moments.all().map(({ note }) => (note && note[3] !== NOBODY ? { id: note[3], mine: yours(note[3]), air: note[4] } : { id: null, mine: false, air: !!note && note[4] }));
        const men = !readable ? [] : kick && kick !== KICKOFF ? [kicker] : madeBy(told).map((id) => inst(id));
        return { play, big: marks[play] || big, who: men.filter((p) => p && p[N.pmap] >= 0).map(personOf) };
      },
    };
  }
  // The game leaks: a new drawing layer for every depth a player passes through, and a hole in a list for everything
  // it removes. It walks through all of it several times a frame, so it gets slower the longer you play.
  // Clean both up between frames.
  function installTidy() {
    const W = '(\\w+)';
    let k = null, list = null;
    for (const name of Object.keys(window)) {
      const o = read(window, name);
      if (!o || typeof o !== 'object' || o === window) continue;
      let keys; try { keys = Object.keys(o).concat(Object.keys(Object.getPrototypeOf(o) || {})); } catch (e) { continue; }
      for (const key of keys) {
        const fn = read(o, key);
        if (typeof fn !== 'function') continue;
        // "make a layer for this depth": var a = new L(); a.id = ...; a.depth = d; a.dynamic = true; room.layers.add(a)
        const m = new RegExp(`var ${W} = new \\w+\\(\\);\\s*\\1\\.\\w+ = [^;]+;\\s*\\1\\.\\w+ = \\w+;\\s*\\1\\.${W} = true;\\s*${W}\\.${W}\\.\\w+\\(\\1\\)`).exec(source(fn));
        if (m) { k = { dynamic: m[2], room: m[3], layers: m[4] }; break; }
      }
      if (k) break;
    }
    if (!k) { console.warn('[brb] drawing layers not found: the game may slow down over time'); return; }
    // An item list: "next free slot" names its two arrays, and "add" names its counter.
    function learn(items) {
      for (const key in items) {
        const s = typeof items[key] === 'function' ? source(items[key]) : '';
        const m = /if \(this\.(\w+)\.length == 0\)\s*\{?\s*return this\.(\w+)\.length;?\s*\}?\s*return this\.\1\.pop\(\)/.exec(s);
        if (m) return { free: m[1], slots: m[2] };
      }
      return null;
    }
    const itemsOf = (layer) => Object.keys(layer).map((key) => layer[key]).find((v) => v && typeof v === 'object' && Array.isArray(v[list.free]) && Array.isArray(v[list.slots]));
    function tidy() {
      const room = read(window, k.room), layers = room && room[k.layers];
      if (!layers) return;
      const all = Object.keys(layers).map((key) => layers[key]).find(Array.isArray);
      if (!all || !all.length) return;
      if (!list) for (const v of Object.values(all.find(Boolean) || {})) if (v && typeof v === 'object' && (list = learn(v))) break;
      if (!list) return;
      for (let i = all.length - 1; i >= 0; i--) {
        const items = all[i] && itemsOf(all[i]);
        if (!items) continue;
        const slots = items[list.slots];
        if (items[list.free].length) {
          let n = 0;
          for (const item of slots) if (item !== null && item !== undefined) slots[n++] = item;
          slots.length = n;
          items[list.free] = [];
          items.length = n;
        }
        if (all[i][k.dynamic] === true && !slots.length) {
          for (const key of Object.keys(layers)) if (key !== 'length' && layers[key] === all.length) layers[key]--;   // its counter
          all.splice(i, 1);
          layers.length = all.length;
        }
      }
    }
    setInterval(() => { try { tidy(); } catch (e) { /* try again next time */ } }, 1000);
    console.log('[brb] drawing cleanup installed');
  }

  if (window.__brbField) return;
  window.__brbField = true;
  const started = Date.now();
  (function attempt() {
    const found = document.querySelector('canvas') ? discover() : 'canvas';
    // Nearly everything shown on players needs the game's drawing, so give it a little time to be there.
    const drawing = window.__brb && window.__brb.sprites && window.__brb.sprites();
    if (typeof found === 'object' && !drawing && Date.now() - started < 10000) setTimeout(attempt, 500);
    else if (typeof found === 'object') { install(found); installCamera(found); installTidy(); }
    else if (Date.now() - started < 60000) setTimeout(attempt, 500);
    else if (found !== 'canvas') console.warn('[brb] could not find:', found);
  })();
})();

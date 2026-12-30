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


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


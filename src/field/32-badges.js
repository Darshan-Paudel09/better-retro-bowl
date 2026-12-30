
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

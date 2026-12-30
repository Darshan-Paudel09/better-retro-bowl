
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

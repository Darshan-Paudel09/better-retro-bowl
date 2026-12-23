
  // WEATHER: more games with rain, snow or wind, decided by the city and the week as the game does, and it matters more.
  // Rain: LONG PASS stops helping (with it off throws are even shorter), passes miss a little, many drops.
  // Snow: both teams are slower and tire fast, throws are a bit shorter and miss a little less, some drops.
  // Wind: high throws drift, and the aiming dots show it.
  // The other team's drives suffer too (28-legend.js).
  const RAIN = 1, SNOW = 2, WINDY_DAY = 0.12;
  const ARM = { rain: 0.9, snow: 0.92 };      // throw power. 0.9 is about 17% less distance. rain: only with LONG PASS off
  const MISS = { [RAIN]: 1, [SNOW]: 0.5 };    // how far off passes are, times MISS_BY
  const MISS_BY = [4.5, 0.2], SHORT = 0.04;   // degrees at accuracy 0, less per point of accuracy. And how much too short or long
  const SNOW_SPEED = 0.85;
  const WINDED = 12.5;                        // snow: points of stamina the ball carrier loses, so he slows down while he runs
  const TIRED = 0.005;                        // snow: speed everyone loses each quarter, per point of stamina below 12
  const DROPS = { [RAIN]: 1, [SNOW]: 0.5 };   // how many catches are dropped, times dropChance
  const dropChance = (skill) => clamp(0.28 - 0.016 * skill, 0.09, 0.26);      // 12% for a 10, 20% for a 5
  // How far the wind moves a pass each tick, in px: more the higher it is (ALOFT per px), but a low one feels it too (LOW).
  // BREEZE is what any wind does, GUST what each point adds. Sideways on a 55 yard throw: about 3 yards in a wind of 1, 5 in a
  // wind of 5. On a 27 yard throw: about 0.7 and 1.3, and 2 in the worst wind (9).
  const BREEZE = 0.0016, GUST = 0.0004, LOW = 95, ALOFT = 0.6;
  const BLOWN = 22, SLIPPED = 1.6;     // px the wind moved a pass, and degrees it slipped, before a sign says so
  function installWeather(N, hooks, team, badges) {
    const practice = window.__brb && window.__brb.practice;
    const say = (words, spot) => { const mod = window.__brb; if (mod && mod.pop) mod.pop(words, 'them', () => spot); };
    let blown = { x: 0, y: 0 };                // how far the wind has moved this pass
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
      const thrown = ball[N.state] === 3;
      if (thrown && !flying && !badges.steady() && !hooks.match()[N.kicking]) {
        const much = MISS[kind()] || 0, luck = () => Math.random() + Math.random() - 1;       // mostly near 0
        const skill = clamp(accuracy, 1, 12);
        const off = luck() * 1.5 * much * (MISS_BY[0] - MISS_BY[1] * skill);
        ball[N.direc] += off;
        if (Math.abs(off) > SLIPPED) say(kind() === SNOW ? 'ICY GRIP' : 'SLIPPED', { x: ball.x, y: ball.y });
        ball[N.velocity] *= 1 + luck() * much * SHORT;
      }
      if (thrown && !flying) blown = { x: 0, y: 0 };
      flying = thrown;
    }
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
      if (!kick && on('weather') && !badges.steady() && wind > 0 && ball[N.height] > 1 && (arguments[2] || hooks.ball()[N.state] === 3)) {
        const push = (BREEZE + GUST * wind) * (LOW + ALOFT * ball[N.height]), angle = sky[N.wind_dir] * Math.PI / 4;
        ball.x += Math.cos(angle) * push;
        ball.y -= Math.sin(angle) * push;
        if (!arguments[2]) {
          const was = Math.hypot(blown.x, blown.y);
          blown.x += Math.cos(angle) * push;
          blown.y -= Math.sin(angle) * push;
          if (was < BLOWN && Math.hypot(blown.x, blown.y) >= BLOWN) say('WIND', ball);      // it follows the ball
        }
      }
      return result;
    };
    // For the sign at the top of the screen before the snap.
    if (window.__brb) window.__brb.sky = () => {
      if (!on('weather') || practice.active) return null;
      try {
        const sky = hooks.weather(), match = hooks.match();
        if (!sky || !match || match[N.kicking] || match[N.down] >= 99 || hooks.ball()[N.state] > 2) return null;
        return { type: Number(sky[N.type]), wind: Number(sky[N.wind]), dir: Number(sky[N.wind_dir]) };
      } catch (e) { return null; }
    };
    const safeKind = () => hooks.safe(kind, 0);
    return {
      long: () => on('longThrow') && safeKind() !== RAIN,                    // does LONG PASS help right now?
      arm: () => { const now = safeKind(); return now === SNOW ? ARM.snow : now === RAIN && !on('longThrow') ? ARM.rain : 1; },
      // Does he drop this one? luck: his roll for this throw, 0 to 1.
      drops: (skill, luck) => { const now = kind(); return luck < dropChance(skill) * (DROPS[now] || 0) ? (now === SNOW ? 'COLD HANDS' : 'WET BALL') : null; },
    };
  }

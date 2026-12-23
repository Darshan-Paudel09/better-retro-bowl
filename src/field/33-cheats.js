  // CHEATS: coaching credits and attributes, for a career that has switched them on. That is for good: the mark is kept in
  // the mod's own storage, and nothing here can take it off. The screens are in src/menu/71-cheats.js.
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
    // One with fewer games played than when we last looked is a new career in the same slot.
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
      if (last === undefined || played < last) return false;
      if (played > last) mod.keepCheater(id, played);
      return true;
    };
    const put = (map, [key, , low, high], value) => {
      const top = `max_${key}`, rated = RATINGS.includes(key);            // with BADGES on, ratings go to 12 on offense
      const v = clamp(Math.round(value), low, rated ? six.limit(map) : high);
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
    // The team as a file, and back. Players are matched by their number for life, or by name and position.
    const playerId = (map) => ['randnum', 'position', 'skin'].map((key) => get(map, key)).join('|');
    const LIMITS = [...RATINGS, ...RATINGS.map((key) => `max_${key}`)];
    const exportTeam = () => ({
      file: TEAM_FILE, version: 1,
      players: list('players').map((map) => ({
        id: playerId(map), name: `${get(map, 'fname')} ${get(map, 'lname')}`, position: get(map, 'position'),
        ...Object.fromEntries([...LIMITS, 'attitude', 'condition'].map((key) => [key, Number(get(map, key)) || 0])),
        badges: ((mod.careers()[playerId(map)] || {}).badges || []).slice(),
      })),
    });
    // Everything in the file is checked before anything changes. Returns what to tell the player.
    function importTeam(text) {
      let data = null;
      try { data = JSON.parse(text); } catch (e) { /* not one of ours */ }
      if (!data || data.file !== TEAM_FILE || data.version !== 1 || !Array.isArray(data.players) || data.players.length > 60) return 'THAT IS NOT A TEAM FILE.';
      const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;
      const known = Object.values(BADGES).flat().map(([id]) => id);
      const good = (p) => p && typeof p === 'object' && typeof p.id === 'string' && typeof p.name === 'string' && LIMITS.every((key) => whole(p[key], 1, TOP_RATING))
        && ['attitude', 'condition'].every((key) => Number.isFinite(p[key]) && p[key] >= 0 && p[key] <= 100)
        && Array.isArray(p.badges) && p.badges.length <= 2 && p.badges.every((b) => known.includes(b));
      if (!data.players.every(good)) return 'THAT FILE HAS BAD NUMBERS IN IT. NOTHING CHANGED.';
      if (!mod.backUp()) return 'COULD NOT MAKE A BACKUP. NOTHING CHANGED.';
      const all = list('players'), nameOf = (map) => `${get(map, 'fname')} ${get(map, 'lname')}`;
      let done = 0;
      for (const p of data.players) {
        const map = all.find((m) => playerId(m) === p.id) ?? all.find((m) => nameOf(m) === p.name && get(m, 'position') === p.position);
        if (map === undefined) continue;
        for (const key of LIMITS) window[hooks.set](map, key, Math.min(p[key], six.limit(map)));
        for (const key of ['attitude', 'condition']) window[hooks.set](map, key, p[key]);
        mod.keepCareer(playerId(map), { badges: p.badges });
        done++;
      }
      saveNow(loaded());
      return `${done} OF ${data.players.length} PLAYERS UPDATED.`;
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
      importTeam: (text) => change(() => (isOn() ? importTeam(text) : 'TURN CHEATS ON FIRST.'), 'THAT DID NOT WORK.'),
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
        for (const f of fields(kind)) if (!['trait', 'age', 'potential'].includes(f[0])) put(map, f, RATINGS.includes(f[0]) ? TOP_RATING : f[3]);
        saveNow(loaded());
      }),
    };
  }


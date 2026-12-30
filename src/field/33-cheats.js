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
          badges: ((mod.careers()[playerId(map)] || {}).badges || []).slice(),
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
        mod.keepCareer(playerId(map), { badges: p.badges });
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


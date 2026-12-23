  // POSITIONS: a back, tight end or receiver can start at one of the other two positions. The mod keeps who plays where, per career,
  // in its own storage, and answers when the game asks for its starters. The screen is src/menu/80-positions.js.
  // He stays the player he is: his own position's speed, strength and badges, at a new spot on the field.
  const LINEUP = [['RB', 2, 0], ['TE 1', 3, 0], ['TE 2', 3, 1], ['WR 1', 4, 0], ['WR 2', 4, 1]];      // name, position, and best or second best there
  const MOVABLE = [2, 3, 4];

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
    const saved = () => { const career = mod.careerNow(); return (career && mod.lineups()[career]) || null; };

    // Who starts at each of the five spots: a record, or null for nobody. own: without anyone out of position.
    function lineup() {
      const men = hooks.team().filter((map) => MOVABLE.includes(homeOf(map)) && fit(map));
      const best = new Map(men.map((map) => [map, starsOf(map)]));
      const at = (job) => men.filter((map) => homeOf(map) === job).sort((a, b) => best.get(b) - best.get(a) || (idOf(a) < idOf(b) ? -1 : 1));
      const own = LINEUP.map(([, job, nth]) => at(job)[nth] || null), moves = saved() || [], used = new Set();
      const start = own.map((_, i) => {
        const man = moves[i] && men.find((map) => !used.has(map) && idOf(map) === moves[i]);
        if (!man) return null;
        used.add(man);
        return man;
      });
      const moved = used.size > 0;
      start.forEach((man, i) => { if (!man && own[i] && !used.has(own[i])) used.add(start[i] = own[i]); });
      start.forEach((man, i) => {
        const next = man ? null : at(LINEUP[i][1]).find((map) => !used.has(map));
        if (next) used.add(start[i] = next);
      });
      return { start, own, moved };
    }
    const active = () => on('positions') && !!saved();
    const startersAt = (job) => {
      const { start, moved } = lineup();
      return moved ? start.filter((man, i) => man !== null && LINEUP[i][1] === job) : null;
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
        if (moved) for (const map of hooks.team()) if (MOVABLE.includes(homeOf(map)) && fit(map)) window[hooks.set](map, 'backup', !start.includes(map));
      });
      return result;
    };
    const retag = () => { const game = hooks.game(); window[tag](game, game); };
    const keep = (moves) => {
      const career = mod.careerNow();
      if (!career) return;
      mod.keepLineup(career, moves.some(Boolean) ? moves : null);
      hooks.safe(retag);
    };
    const named = (map) => `${String(field(map, 'fname')).slice(0, 1)}.${field(map, 'lname')}`.toUpperCase();
    // The player whose page is open, or null if he can't move.
    const profile = () => {
      const game = hooks.game(), map = game ? game[N.player_profile] : -1;
      return on('positions') && map >= 0 && hooks.team().includes(map) && MOVABLE.includes(homeOf(map)) ? map : null;
    };
    mod.canSwitch = () => { try { return profile() !== null; } catch (e) { return false; } };
    mod.positions = {
      // For the screen: him, and who has each spot.
      profile() {
        try {
          const map = profile();
          if (map === null) return null;
          const { start, moved } = lineup(), now = start.indexOf(map);
          return {
            name: `${field(map, 'fname')} ${field(map, 'lname')}`.toUpperCase(), home: POSITIONS[homeOf(map)], fit: fit(map), moved, now: now < 0 ? '' : LINEUP[now][0],
            spots: start.map((man, i) => ({ label: LINEUP[i][0], who: man === null ? '' : named(man), home: man === null ? '' : POSITIONS[homeOf(man)], out: man !== null && homeOf(man) !== LINEUP[i][1], him: man === map })),
          };
        } catch (e) { return null; }
      },
      // Puts him at a spot. Whoever had it takes his old one, or sits if he had none.
      put(i) {
        const map = profile();
        if (map === null || !fit(map) || !LINEUP[i]) return false;
        const { start, own } = lineup(), holder = start[i], from = start.indexOf(map);
        if (holder === map) return false;
        for (const man of [map, holder]) if (man !== null && !(Number(field(man, 'randnum')) >= 0)) window[hooks.set](man, 'randnum', Math.floor(Math.random() * 1000));    // the game gives it to him on his first play
        const team = hooks.team().map(idOf), out = [idOf(map), holder === null ? '' : idOf(holder)];
        const moves = LINEUP.map((_, n) => (saved() || [])[n] || null).map((id) => (out.includes(id) || !team.includes(id) ? null : id));       // and whoever left the team
        const mark = (n, man) => { moves[n] = man === null || man === own[n] ? null : idOf(man); };
        mark(i, map);
        if (from >= 0) mark(from, holder);
        keep(moves);
        return true;
      },
      reset: () => keep([]),
    };
  }

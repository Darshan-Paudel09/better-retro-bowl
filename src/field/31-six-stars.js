  // 5.5 AND 6 STARS, for your offense and kicker while BADGES is on. They work like the game's own stars: a talent spotter
  // coach makes 5 star potential 6 while you have him, the player levels up, and you spend his upgrades. Ratings go past
  // 10, up to 12. Those numbers are kept on the player in the career itself. Without the mod the
  // game reads anything above 10 as 10.
  const TOP_RATING = 12;
  const HALF_STAR = 42, SIX_STARS = 45;      // his four ratings added up. All 10s, 40, is still 5 stars
  const RATINGS = ['skill', 'speed', 'strength', 'stamina'];
  const PRIME = 30;                          // the game's age limit too
  const GAMES_PER_LEVEL = 8;                 // about how often a 5 star player with room above levels up: a half star a season
  const STAR_RED = 0x261fd6;                 // the red of BETTER BOWL (blue, green, red)

  function installSixStars(N, hooks, team, lists) {
    const mod = window.__brb, none = { limit: () => 10, stars: () => 0, raise() {}, grow() {} };
    const lost = ['set', 'potentialStars', 'spotted'].find((name) => !hooks[name]) || (!team.read || !team.stars ? 'player records' : '');
    if (!mod || lost) { console.warn('[brb] 6 stars not available: game function not found:', lost); return none; }
    const S = mod.sprites && mod.sprites();    // without it the red stars can't be drawn, so nobody shows more than 5
    const get = (map, key) => Number(window[team.read](map, key)) || 0;
    const canReach = (map) => on('badges') && !!lists[get(map, 'position')];
    const total = (map, before) => RATINGS.reduce((sum, key) => sum + get(map, before + key), 0);
    const above = (sum) => (sum >= SIX_STARS ? 12 : sum >= HALF_STAR ? 11 : 10);
    // The game's own star counts, in half stars, going on to 11 and 12.
    const wrap = (name, before) => {
      const stars = window[name];
      window[name] = function (self, other, map) {
        const n = stars.apply(this, arguments);
        if (n < 10) return n;                                      // the game has no picture past 10
        return hooks.safe(() => {
          if (!S || !canReach(map)) return 10;
          const now = above(total(map, ''));
          return !before ? now : total(map, before) >= SIX_STARS ? 12 : now;       // potential is 5 or 6 stars, 5.5 only if he is that already
        }, 10);
      };
    };
    wrap(team.stars, '');
    wrap(hooks.potentialStars, 'max_');
    const idOf = (map) => ['randnum', 'position', 'skin'].map((key) => get(map, key)).join('|');   // his number for life, as for badges
    const reaches = (map) => !!lists[get(map, 'position')];                // with BADGES on or off, so switching it off loses nothing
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

    // 6 star potential: every limit goes to 10, then random ones up to 12 until there is room for the 6th star.
    function raise(map) {
      for (const key of RATINGS) if (get(map, `max_${key}`) < 10) window[hooks.set](map, `max_${key}`, 10);
      for (let i = 0; i < 200 && total(map, 'max_') < SIX_STARS; i++) {
        const key = `max_${RATINGS[Math.floor(Math.random() * 4)]}`;
        window[hooks.set](map, key, Math.min(TOP_RATING, get(map, key) + 1));
      }
    }
    // While a talent spotter coaches the offense, 5 star potential is 6. It is lent: when he goes so does the room above,
    // but a rating keeps what it has, and a player who made it to 6 stars stays there. The game's own half star for
    // players below 5 comes first, and whoever got that from this coach needs another one to go past 5.
    const SPOTTER = 2, spotter = mod.spotter;
    const coachId = (coach) => ['fname', 'lname', 'randnum'].map((key) => window[team.read](coach, key)).join('|');
    function spotterOnStaff() {
      const list = hooks.game()[N.stafflist];
      for (let i = 0; i < 6; i++) {
        let coach;
        try { coach = window[hooks.at](list, i); } catch (e) { return null; }
        if (!(coach >= 0)) return null;
        if (get(coach, 'position') !== 101 && get(coach, 'trait') === SPOTTER) return coach;
      }
      return null;
    }
    function lend() {
      if (!on('badges') || (mod.practice && mod.practice.active) || !(hooks.game()[N.stafflist] >= 0)) return;
      const coach = spotterOnStaff(), done = coach ? spotter.raised[coachId(coach)] || [] : [];
      let changed = false;
      for (const map of hooks.team()) {
        if (!canReach(map)) continue;
        const id = idOf(map), potential = potentialOf(map);
        if (coach && potential >= 10 && potential < 12 && !done.includes(id)) {
          if (!mod.backUp(true)) return;
          raise(map);
          spotter.lent[id] = changed = true;
        } else if (spotter.lent[id] && starsOf(map) >= 12) {            // he earned it
          delete spotter.lent[id];
          changed = true;
        } else if (spotter.lent[id] && !coach) {
          for (const key of RATINGS) if (get(map, `max_${key}`) > 10) window[hooks.set](map, `max_${key}`, Math.max(10, get(map, key)));
          delete spotter.lent[id];
          changed = true;
        }
      }
      if (changed) mod.keepSpotter();
    }
    const spotted = window[hooks.spotted];
    window[hooks.spotted] = function (self, other, coach) {
      const below = hooks.safe(() => (get(coach, 'position') !== 101 ? hooks.team().filter((map) => reaches(map) && potentialOf(map) < 10).map(idOf) : []), []);
      const result = spotted.apply(this, arguments);
      hooks.safe(() => {
        if (below.length) { spotter.raised[coachId(coach)] = below; mod.keepSpotter(); }
        lend();
      });
      return result;
    };
    // At 5 stars the game's levels take years each. With room above, a good game is worth more.
    function grow(map, gained) {
      if (!canReach(map) || starsOf(map) < 10 || potentialOf(map) <= 10 || !RATINGS.some((key) => get(map, key) < get(map, `max_${key}`))) return;
      const need = get(map, 'xp_level') * 100 / GAMES_PER_LEVEL;
      window[hooks.set](map, 'xp_gain', Math.round(get(map, 'xp_gain') + need * clamp(gained / 30, 0.5, 1.5)));
    }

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
    return { limit: (map) => (canReach(map) ? TOP_RATING : 10), stars: starsOf, potential: potentialOf, raise, grow };
  }

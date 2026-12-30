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

  // POSITIONS: a back, tight end or receiver can start at one of the other two positions. One at a time: he fills
  // in for a starter, who sits, or takes an open spot. If he started himself, the next man at his own position starts for him. The mod keeps it per career, in its own storage, and answers when the
  // game asks for its starters. The screen is src/menu/80-positions.js.
  // He stays the player he is: his own position's speed, strength and badges, at a new spot on the field.
  const LINEUP = [['RB', 2, 0], ['TE', 3, 0], ['TE', 3, 1], ['WR', 4, 0], ['WR', 4, 1]];      // name, position, and best or second best there
  const MOVABLE = [2, 3, 4], SWITCHED = 0x3ce6ff;                // yellow: blue, green, red

  // Small letters for his own position on a player card, five rows each. The game's own are too big to fit beside his head.
  const TINY = {
    '(': ['01', '10', '10', '10', '01'], ')': ['10', '01', '01', '01', '10'],
    R: ['110', '101', '110', '101', '101'], B: ['110', '101', '110', '101', '110'], T: ['111', '010', '010', '010', '010'],
    E: ['111', '100', '110', '100', '111'], W: ['10001', '10001', '10101', '10101', '01010'],
  };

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
    const ready = (map) => !!Number(field(map, 'resting')) && !(Number(field(map, 'condition')) < 0) && !Number(field(map, 'suspended'));      // benched, but could play
    const saved = () => { const career = mod.careerNow(); return (career && mod.lineups()[career]) || null; };

    // Who starts at each of the five spots: a record, or null for nobody. own: without the switch. While the man who was switched
    // is hurt or gone, everyone is back home.
    function lineup(move = saved()) {
      const men = hooks.team().filter((map) => MOVABLE.includes(homeOf(map)) && fit(map));
      const best = new Map(men.map((map) => [map, starsOf(map)]));
      const at = (job) => men.filter((map) => homeOf(map) === job).sort((a, b) => best.get(b) - best.get(a) || field(b, 'randnum') - field(a, 'randnum'));      // a tie goes to the higher number, as in the game
      const own = LINEUP.map(([, job, nth]) => at(job)[nth] || null), man = move && men.find((map) => idOf(map) === move.id);
      if (!man) return { start: own, own, moved: null };
      const start = own.map(() => null);
      start[move.at] = man;
      const sits = (map) => idOf(map) === move.sits;               // whose spot he took: he only plays if nobody else is left
      start.forEach((there, i) => {
        const left = at(LINEUP[i][1]).filter((map) => !start.includes(map));
        if (!there) start[i] = left.find((map) => !sits(map)) || left[0] || null;
      });
      return { start, own, moved: man };
    }
    const active = () => on('positions') && !!saved();
    const startersAt = (job) => {
      const { start, moved } = lineup();
      return moved !== null ? start.filter((man, i) => man !== null && LINEUP[i][1] === job) : null;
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
        if (moved !== null) for (const map of hooks.team()) if (MOVABLE.includes(homeOf(map)) && fit(map)) window[hooks.set](map, 'backup', !start.includes(map));
      });
      return result;
    };
    const retag = () => { const game = hooks.game(); window[tag](game, game); };
    const keep = (move) => {
      const career = mod.careerNow();
      if (!career) return;
      mod.keepLineup(career, move);
      hooks.safe(retag);
    };
    // A starter can only leave his spot for another man's if someone at his own position can start for him.
    const spare = (map, own) => !own.includes(map) || movable().some((one) => homeOf(one) === homeOf(map) && fit(one) && !own.includes(one));
    const named = (map) => `${String(field(map, 'fname')).slice(0, 1)}.${field(map, 'lname')}`.toUpperCase();
    const movable = () => hooks.team().filter((map) => MOVABLE.includes(homeOf(map)));
    const number = (map) => { if (!(Number(field(map, 'randnum')) >= 0)) window[hooks.set](map, 'randnum', Math.floor(Math.random() * 1000)); };      // the game gives it to him on his first play
    // Benches whoever would start at his own position ahead of him, but nobody in kept. Says if he starts now.
    function clearWay(map, kept) {
      for (let n = 0; n < 8; n++) {
        const { start } = lineup();
        if (start.includes(map)) return true;
        const next = start.find((man, at) => man !== null && LINEUP[at][1] === homeOf(map) && !kept.includes(man));
        if (next === undefined || !mod.positions.bench(next, true)) break;
      }
      return lineup().start.includes(map);
    }
    mod.positions = {
      // For the screen: everyone who can move, and who has each spot. null with nobody to move.
      now() {
        try {
          if (!on('positions') || !movable().length) return null;
          const { start, own, moved } = lineup();
          return {
            moved,
            men: movable().sort((a, b) => homeOf(a) - homeOf(b) || starsOf(b) - starsOf(a)).map((map) => {
              const i = start.indexOf(map);
              return { id: map, name: named(map), home: POSITIONS[homeOf(map)], fit: fit(map), spare: spare(map, own), out: Number(field(map, 'condition')) < 0 ? 'INJURED' : Number(field(map, 'suspended')) ? 'SUSPENDED' : Number(field(map, 'resting')) ? 'BENCHED' : '', stars: starsOf(map) / 2, now: i < 0 ? '' : LINEUP[i][0], switched: i >= 0 && homeOf(map) !== LINEUP[i][1] };
            }),
            spots: start.map((map, i) => ({ label: LINEUP[i][0], id: map, who: map === null ? '' : named(map), home: map === null ? '' : POSITIONS[homeOf(map)] })),
          };
        } catch (e) { return null; }
      },
      // Puts a man at a spot of another position, in place of any switch before. Whoever had the spot sits.
      // Only one man is ever out of position. Dropped on the one who is, he takes over the switch, and the other goes back home.
      put(map, i) {
        const spot = LINEUP[i], sat = !!Number(field(map, 'resting'));
        if (!movable().includes(map) || !(fit(map) || ready(map)) || !spot || homeOf(map) === spot[1]) return false;
        const { own } = lineup(null);                                // while he is benched his own spot does without him already
        if (own[i] !== null && !spare(map, own)) return false;
        const { start, moved } = lineup(), there = start[i];         // the man on the card he was dropped on is the one who sits
        const sits = there !== null && there === moved ? saved().sits : null;                       // whoever sat for the last one still does
        if (sat) this.bench(map, false);
        for (const one of [map, there]) if (one !== null) number(one);
        keep({ id: idOf(map), at: i, sits: sits !== null ? sits : there === null || there === map ? '' : idOf(there) });
        return true;
      },
      // Two starters trade places, when one of them is the man out of position and only one will be afterwards: both have
      // the same position of their own, or both play the same one now. Nobody else moves.
      trade(map, i) {
        const { start, moved } = lineup(), from = start.indexOf(map), there = start[i];
        if (from < 0 || !there || there === map || (map !== moved && there !== moved)) return false;
        const { sits } = saved(), mate = map === moved ? there : map, out = start.indexOf(moved), other = start.indexOf(mate);
        if (LINEUP[out][1] === LINEUP[other][1]) { keep({ id: idOf(moved), at: other, sits }); return true; }
        if (homeOf(mate) !== homeOf(moved)) return false;
        number(mate);
        keep({ id: idOf(mate), at: out, sits });
        return clearWay(moved, start);
      },
      reset: () => keep(null),
      // Starts a man at his own position, in place of whoever has that spot, who is benched. So is anyone better who would come in for him.
      start(map, i) {
        const spot = LINEUP[i];
        if (!movable().includes(map) || !(fit(map) || ready(map)) || !spot || homeOf(map) !== spot[1]) return false;
        const first = lineup();
        if (first.start.includes(map) && first.moved !== map) return false;
        const theirs = first.start[i];
        if (first.moved === map || (theirs !== null && theirs === first.moved)) keep(null);
        const kept = first.start.filter((man, at) => man !== null && at !== i && man !== map);       // the other cards stay as they are
        if (theirs !== null && theirs !== first.moved && theirs !== map) this.bench(theirs, true);   // the man he was dropped on sits
        if (Number(field(map, 'resting'))) this.bench(map, false);
        return clearWay(map, kept);
      },
      // To the bench or off it, like BENCH on his page: a tired player (condition under 40) gains or loses 15 morale for it.
      bench(map, sit) {
        if (!movable().includes(map) || !!Number(field(map, 'resting')) === sit) return false;
        if (Number(field(map, 'condition')) < 40) window[hooks.set](map, 'attitude', clamp(Number(field(map, 'attitude')) + (sit ? 15 : -15), 1, 100));
        window[hooks.set](map, 'resting', sit);
        const move = saved();
        if (sit && move && move.id === idOf(map)) keep(null); else hooks.safe(retag);
        return true;
      },
      // The roster sorts its cards and grays out who sits only when it opens, so open it again.
      showRoster() {
        if (!hooks.sameRoom) return;
        const [go, page, now] = hooks.sameRoom;
        hooks.safe(() => window[go](window[page][now]()));
      },
    };

    // On the player cards of whoever is switched: the position he plays now in yellow, and his own small and white over his head.
    if (!hooks.sameRoom) console.warn('[brb] roster page not found: a switch shows the next time you open it');
    const S = mod.sprites && mod.sprites(), write = hooks.text && window[hooks.text], colour = hooks.setColour && window[hooks.setColour];
    if (!write || !colour) { console.warn('[brb] player cards not found: they only show his own position'); return; }
    const playsNow = (map) => {
      if (!active() || !MOVABLE.includes(homeOf(map))) return '';
      const i = lineup().start.indexOf(map);
      return i >= 0 && LINEUP[i][1] !== homeOf(map) ? LINEUP[i][0] : '';
    };
    window[hooks.text] = function (self, other, x, y, words) {
      const card = self && self[N.pmap] > 0 && self[N.sprite_width] === 64 && self[N.sprite_height] === 80 && y - self.y < 20 && words === POSITIONS[homeOf(self[N.pmap])];
      const now = card && hooks.safe(() => playsNow(self[N.pmap]), '');
      if (!now) return write.apply(this, arguments);
      const letters = [...`(${words})`];
      const wide = letters.reduce((sum, letter) => sum + TINY[letter][0].length + 1, -1);
      let left = Math.round(self.x + 33 - wide / 2);
      if (S) for (const letter of letters) {
        TINY[letter].forEach((row, down) => [...row].forEach((dot, across) => { if (dot === '1') S.fill(self, left + across, y - 5 + down, 1, 1, 0xffffff, 1); }));
        left += TINY[letter][0].length + 1;
      }
      colour(SWITCHED);
      try { return write.call(this, self, other, x, y, now); } finally { colour(0xffffff); }
    };
  }

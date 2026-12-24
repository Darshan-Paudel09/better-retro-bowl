
  // RECEIVING and RUSHING on a tight end's or receiver's page, the way the game does it for a running back. The game has
  // always counted their runs, it just never showed them. RECEIVING is what opens first.
  const TAB_LEFT = 316, TAB_RIGHT = 397, TAB_TOP = 232;       // where the game keeps the two buttons
  const KINDS = ['stat_', 'season_', 'career_'];              // the page's three columns

  function installReceiverRushing(N, hooks, team) {
    const mod = window.__brb, words = hooks.words && window[hooks.words];
    if (!words || !hooks.newList || !hooks.addRow || !hooks.shownKey || !team.read || !['lines', 'stat_type', 'stat_view'].every((name) => typeof N[name] === 'string')) {
      console.warn('[brb] stats page not found: no rushing stats for receivers');
      return;
    }
    let tabs = [], shown = null;
    // The player on the page, if he is a tight end or a receiver.
    const receiver = () => {
      const game = hooks.game(), map = game ? game[N.player_profile] : -1;
      return map >= 0 && [3, 4].includes(Number(window[team.read](map, 'position'))) ? { game, map } : null;
    };
    // Someone new on the page: start with what he caught. The game makes the columns first, then the buttons.
    const open = () => {
      const his = receiver(), game = hooks.game(), now = game ? game[N.player_profile] : null;
      if (his && shown !== now) game[N.stat_view] = 1;
      shown = now;
      return his;
    };
    const tab = (self) => self && (tabs.includes(self) || (self.y === TAB_TOP && (self.x === TAB_LEFT || self.x === TAB_RIGHT)));     // 43-button-rows.js moves them
    // The column the game is writing, up to its fumbles, with his runs in place of his catches.
    const rewrite = (self, map) => {
      const say = (key) => words(self, self, key), of = (key) => Number(window[team.read](map, KINDS[self[N.stat_type]] + key)) || 0;
      const old = [], runs = of('rush_attempts'), yards = Math.round(of('rush_yards'));     // like the game: the average of the yards it shows
      for (let i = 0; i < 12; i++) { const row = window[hooks.at](self[N.lines], i); if (typeof row !== 'string') break; old.push(row); }
      const list = window[hooks.newList](), row = (key, value) => window[hooks.addRow](list, `${say(key)}: ${value}`);
      window[hooks.addRow](list, `shad_${say('ui_Rushing')}`);
      for (const line of old.slice(1, -5)) window[hooks.addRow](list, line);          // this week's opponent, or the games played
      row('ui_stat_attempts', runs);
      row('ui_stat_yards', yards);
      row('ui_stat_average', (runs ? yards / runs : 0).toFixed(1));
      row('ui_stat_longest', Math.round(of('rush_longest')));
      row('ui_stat_touchdowns', of('rush_touchdowns'));
      row('ui_stat_fumbles', of('fumbles'));
      self[N.lines] = list;                                    // the game's own next rows, his returns, go on this one
    };
    window[hooks.words] = function (self, other, key) {
      if (key === 'ui_Passing' || key === 'ui_Rushing') {
        const swap = tab(self) && hooks.safe(() => {
          if (!open()) return false;
          tabs = tabs.filter((t) => t.x !== self.x).concat(self);
          return key === 'ui_Passing';
        });
        if (swap) return words.call(this, self, other, 'ui_Receiving');
      } else if (key === 'ui_stat_fumbles' && self && self[N.lines] >= 0 && self[N.stat_type] >= 0) {
        hooks.safe(() => { const his = open(); if (his && his.game[N.stat_view] === 2) rewrite(self, his.map); });
      }
      return words.apply(this, arguments);
    };
    // Told by src/menu/90-placement.js after a frame: is a player's stats page open? The game hides the two buttons as it makes them.
    mod.statTabs = (onPage) => {
      if (onPage && receiver()) for (const t of tabs) t[hooks.shownKey] = true;
      if (!onPage) { shown = null; tabs = []; }
    };
  }

  // The end of a season. The game rates everyone on receiving and rushing yards, but only on the touchdowns they caught or threw,
  // and its table of the season only shows what tight ends and receivers caught. Here the runs count, and show the way a back's do.
  const RUN_ROWS = { l_attcmp: ['attempts', 'rush_attempts'], l_yards: ['yards', 'rush_yards'], l_tds: ['touchdowns', 'rush_touchdowns'] };
  function installSeasonRushing(N, hooks, team) {
    const of = (map, key) => Number(window[team.read](map, `season_${key}`)) || 0;
    const rate = hooks.awards && window[hooks.awards];
    if (rate && hooks.set && team.read) window[hooks.awards] = function () {
      const men = hooks.safe(() => hooks.team().map((map) => [map, of(map, 'touchdowns'), of(map, 'rush_touchdowns')]).filter(([, , runs]) => runs > 0), []);
      const put = (sum) => { for (const [map, caught, runs] of men) window[hooks.set](map, 'season_touchdowns', caught + (sum ? runs : 0)); };
      put(true);
      try { return rate.apply(this, arguments); } finally { put(false); }                 // only while it does the ratings
    };
    else console.warn('[brb] season ratings not found: rushing touchdowns do not count');

    const write = hooks.text && window[hooks.text], names = Object.keys(RUN_ROWS);
    if (!write || !hooks.newList || !hooks.addRow || !team.read || ![...names, 'l_pname', 'l_pos'].every((name) => typeof N[name] === 'string')) {
      console.warn('[brb] season table not found: no rushing stats for receivers there');
      return;
    }
    const done = new WeakSet();
    const fill = (self) => {
      const at = (name, i) => window[hooks.at](self[N[name]], i), men = hooks.team().filter((map) => [3, 4].includes(Number(window[team.read](map, 'position'))));
      const lists = names.map(() => window[hooks.newList]());
      for (let i = 0; i < 40 && typeof at('l_pname', i) === 'string'; i++) {
        const his = [3, 4].includes(Number(at('l_pos', i))) && window[team.read](men[0], 'lname') === at('l_pname', i) ? men.shift() : null;
        names.forEach((name, n) => window[hooks.addRow](lists[n], his === null ? at(name, i) : RUN_ROWS[name].map((key) => Math.round(of(his, key))).join('/')));
      }
      names.forEach((name, n) => { self[N[name]] = lists[n]; });
    };
    window[hooks.text] = function (self) {
      if (self && self[N.l_attcmp] >= 0 && !done.has(self)) { done.add(self); hooks.safe(() => fill(self)); }
      return write.apply(this, arguments);
    };
    // The names over their columns, the ones a back has. The kicker's yards share a name with theirs, so only between these two.
    const HEADS = { short_Receptions: 'short_RecepCarries', tla_Yards: 'short_YardsRush', short_Touchdowns: 'short_TdsRush' };
    const words = hooks.words && window[hooks.words];
    let theirs = false;
    if (words) window[hooks.words] = function (self, other, key) {
      if (!self || !(self[N.l_attcmp] >= 0)) return words.apply(this, arguments);
      if (key === 'short_Receptions') theirs = true; else if (key === 'short_Average') theirs = false;
      return words.call(this, self, other, theirs && HEADS[key] || key);
    };
  }

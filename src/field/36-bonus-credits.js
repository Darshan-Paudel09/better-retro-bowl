  // BONUS CC: coaching credits you earn count double on Extreme and triple on LEGEND. Every credit the game hands out while
  // you play (after a game, for the title, when a maxed out player levels up) flies across the screen as a coin worth so much,
  // and is added when it lands. So the coin is made worth more, and nothing in the career is touched directly.
  // BONUS XP does the same for what your players and both coordinators learn from a game.
  const CREDIT_COIN = 1, BONUS_EXTREME = 2, BONUS_LEGEND = 3;      // the other kind of coin is half a star for a coach

  function installBonuses(N, hooks, team, legend) {
    const practice = (window.__brb && window.__brb.practice) || {};
    const times = (option) => {
      if (!on(option) || practice.active) return 1;
      if (legend.active()) return BONUS_LEGEND;
      return Number(hooks.game()[N.op_difficulty]) === EXTREME ? BONUS_EXTREME : 1;
    };
    bonusXp(hooks, team, () => hooks.safe(() => times('bonusXp'), 1));
    const parts = [N.des_x, N.des_y, N.value, N.type, N.pmap].map((name) => `.${name} = `);
    const key = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 10 && parts.every((part) => source(fn).includes(part));
    });
    if (!key) { console.warn('[brb] BONUS CC not available: credit coins not found'); return; }
    const coin = window[key];                                   // (self, other, x, y, to x, to y, worth, kind, record, sound)
    window[key] = function (...args) {
      if (Number(args[7]) === CREDIT_COIN) args[6] = Number(args[6]) * hooks.safe(() => times('bonus'), 1);
      return coin.apply(this, args);
    };
  }

  // One function adds up everyone's XP after a game, so what it adds is made bigger while it runs. Levels you buy and XP
  // from messages keep the size the game shows.
  function bonusXp(hooks, team, times) {
    const over = hooks.gameOver && window[hooks.gameOver];
    if (!over || !hooks.set || !team.read) { console.warn('[brb] BONUS XP not available: player records not found'); return; }
    window[hooks.gameOver] = function () {
      const more = times();
      if (more === 1) return over.apply(this, arguments);
      const set = window[hooks.set];
      window[hooks.set] = function (record, key, value) {
        if (key !== 'xp_gain') return set.apply(this, arguments);
        const had = Number(window[team.read](record, key)) || 0;
        return set.call(this, record, key, value > had ? had + (value - had) * more : value);
      };
      try { return over.apply(this, arguments); } finally { window[hooks.set] = set; }
    };
  }

  // BONUS CC: coaching credits you earn count double on Extreme and triple on LEGEND. Every credit the game hands out while
  // you play (after a game, for the title, when a maxed out player levels up) flies across the screen as a coin worth so much,
  // and is added when it lands. So the coin is made worth more, and nothing in the career is touched directly.
  // The credits for winning the Retro Bowl go by the whole season instead: its easiest game says how much they count.
  // BONUS XP does the same for what your players and both coordinators learn from a game.
  const CREDIT_COIN = 1, BONUS_EXTREME = 2, BONUS_LEGEND = 3;      // the other kind of coin is half a star for a coach
  const TITLE_CREDITS = 10;                                        // what the game pays for the title, in one coin without a sound

  function installBonuses(N, hooks, team, legend) {
    const practice = (window.__brb && window.__brb.practice) || {};
    const level = () => (legend.active() ? BONUS_LEGEND : Number(hooks.game()[N.op_difficulty]) === EXTREME ? BONUS_EXTREME : 1);
    const times = (option) => (!on(option) || practice.active ? 1 : level());
    const mod = window.__brb, year = () => Number(hooks.game()[N.year]), over = hooks.gameOver && window[hooks.gameOver];
    if (over) window[hooks.gameOver] = function () {               // counted with BONUS off too, so it can be turned on later
      hooks.safe(() => { const career = !practice.active && mod.careerNow(); if (career) mod.keepHard(career, year(), Math.min(level(), mod.hard(career, year()) || BONUS_LEGEND)); });
      return over.apply(this, arguments);
    };
    const title = () => (on('bonus') && !practice.active ? mod.hard(mod.careerNow(), year()) || level() : 1);
    bonusXp(hooks, team, () => hooks.safe(() => times('bonusXp'), 1));
    const parts = [N.des_x, N.des_y, N.value, N.type, N.pmap].map((name) => `.${name} = `);
    const key = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 10 && parts.every((part) => source(fn).includes(part));
    });
    if (!key) { console.warn('[brb] BONUS CC not available: credit coins not found'); return; }
    const coin = window[key];                                   // (self, other, x, y, to x, to y, worth, kind, record, sound)
    window[key] = function (...args) {
      if (Number(args[7]) === CREDIT_COIN) args[6] = Number(args[6]) * hooks.safe(() => (Number(args[6]) === TITLE_CREDITS && !args[9] ? title() : times('bonus')), 1);
      return coin.apply(this, args);
    };
  }

  // One function adds up everyone's XP after a game, so what it adds is made bigger while it runs. Levels you buy and XP
  // from messages keep the size the game shows. Past 5 stars it doesn't count (31-six-stars.js): that one uses hooks.plain.
  function bonusXp(hooks, team, times) {
    const over = hooks.gameOver && window[hooks.gameOver];
    if (!over || !hooks.set || !team.read) { console.warn('[brb] BONUS XP not available: player records not found'); return; }
    window[hooks.gameOver] = function () {
      const more = times();
      if (more === 1) return over.apply(this, arguments);
      const set = window[hooks.set];
      Object.assign(hooks, { xpTimes: more, plain: { set } });
      window[hooks.set] = function (record, key, value) {
        if (key !== 'xp_gain') return set.apply(this, arguments);
        const had = Number(window[team.read](record, key)) || 0;
        return set.call(this, record, key, value > had ? had + (value - had) * more : value);
      };
      try { return over.apply(this, arguments); } finally { window[hooks.set] = set; Object.assign(hooks, { xpTimes: 1, plain: null }); }
    };
  }

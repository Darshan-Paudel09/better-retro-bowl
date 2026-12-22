  // BONUS CC: coaching credits you earn count double on Extreme and triple on LEGEND. Every credit the game hands out while
  // you play (after a game, for the title, when a maxed out player levels up) flies across the screen as a coin worth so much,
  // and is added when it lands. So the coin is made worth more, and nothing in the career is touched directly.
  const CREDIT_COIN = 1, BONUS_EXTREME = 2, BONUS_LEGEND = 3;      // the other kind of coin is half a star for a coach

  function installBonusCredits(N, hooks, legend) {
    const parts = [N.des_x, N.des_y, N.value, N.type, N.pmap].map((name) => `.${name} = `);
    const key = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 10 && parts.every((part) => source(fn).includes(part));
    });
    if (!key) { console.warn('[brb] BONUS CC not available: credit coins not found'); return; }
    const practice = (window.__brb && window.__brb.practice) || {};
    const times = () => {
      if (!on('bonus') || practice.active) return 1;
      if (legend.active()) return BONUS_LEGEND;
      return Number(hooks.game()[N.op_difficulty]) === EXTREME ? BONUS_EXTREME : 1;
    };
    const coin = window[key];                                   // (self, other, x, y, to x, to y, worth, kind, record, sound)
    window[key] = function (...args) {
      if (Number(args[7]) === CREDIT_COIN) args[6] = Number(args[6]) * hooks.safe(times, 1);
      return coin.apply(this, args);
    };
  }


  // Every receiver has his own route color, and his initials are written in it, so you can tell who runs what where routes
  // cross. Part of NEW PLAYS. The running back keeps the game's blue and a blocker its white.
  const ROUTE_COLORS = { 9: 0x3ce6ff, 11: 0xe07bff, 10: 0x3c9cff, 8: 0x9dff7a };      // by his place in the lineup: yellow, pink, orange, green (blue, green, red)

  function installRouteColors(N, hooks) {
    const world = window.global, sourceOf = (k) => { const fn = read(window, k); return typeof fn === 'function' ? source(fn) : ''; };
    const key = Object.keys(window).find((k) => { const s = sourceOf(k); return s.includes(`.${N.my_route_startx}`) && s.includes(`.${N.my_route_end_dir} = 999`) && s.includes('2.5'); });
    if (!key || !N.c_routes || !world) { console.warn('[brb] route drawing not found: every route has the same color'); return; }
    const draw = window[key], colorOf = (self) => (!on('plays') ? undefined : self[N.inum] === 2 ? world[N.c_routes_rb] : ROUTE_COLORS[self[N.inum]]);      // blue even when he lines up out wide
    window[key] = function (self) {
      const mine = colorOf(self), own = world[N.c_routes];
      if (mine === undefined) return draw.apply(this, arguments);
      world[N.c_routes] = mine;
      try { return draw.apply(this, arguments); } finally { world[N.c_routes] = own; }
    };
    // His initials: (self, other, x, y, words, wide, high, turn, four corner colors, alpha).
    const write = hooks.initials;
    if (!write) { console.warn('[brb] initials not found: they stay black'); return; }
    const text = window[write];
    window[write] = function (self, other, x, y, words, ...rest) {
      const mine = self && words && words === self[N.pos_name3] && !self[N.te_blocking] ? colorOf(self) : undefined;
      if (mine === undefined) return text.apply(this, arguments);
      text(self, other, x + 1.5, y + 1.5, words, ...rest);                      // the game's black behind it
      return text(self, other, x, y, words, ...rest.slice(0, 3), mine, mine, mine, mine, ...rest.slice(7));
    };
  }


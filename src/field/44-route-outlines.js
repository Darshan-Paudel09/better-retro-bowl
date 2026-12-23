  // Two routes that cross or run over each other get a dark outline, so you can see which receiver goes where.
  const ROUTE_WIDE = 8, ROUTE_TOUCH = 6;                          // px: a route with its outline (the game's line is 5), and how close counts as touching

  function installRouteOutlines(N, hooks) {
    const key = Object.keys(window).find((k) => {
      const fn = read(window, k), s = typeof fn === 'function' ? source(fn) : '';
      return s.includes(`.${N.my_route_startx}`) && s.includes(`.${N.my_route_end_dir} = 999`) && s.includes('2.5');
    });
    const s = key ? source(window[key]) : '';
    // The game's own tools, by how it uses them there.
    const [, colour, fade] = /(\w+)\(0\);\s*(\w+)\(yyftime/.exec(s) || [];
    const [, count] = new RegExp(`= (\\w+)\\(\\w+\\.${N.my_route}\\)`).exec(s) || [];
    const [pointX, pointY] = [...s.matchAll(new RegExp(`(\\w+)\\(\\w+\\.${N.my_route}, \\w+\\)`, 'g'))].map((m) => m[1]);
    const [, line] = /(\w+)\(\w+, yyfplus\([^;]*, 5\);/.exec(s) || [];
    const [, disc] = /(\w+)\(\w+, yyfplus\([^;]*, 2\.5, 0\);/.exec(s) || [];
    if (![colour, fade, count, pointX, pointY, line, disc].every((k) => k && typeof read(window, k) === 'function') || typeof N.my_route_alpha !== 'string') {
      console.warn('[brb] route drawing not found: no outlines where routes cross');
      return;
    }
    const routes = new Map();                                     // player -> { sign, at, points, touches }
    const between = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const off = (p, a, b) => {                                    // from a point to a stretch of route
      const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
    };
    const meet = (a, b, c, d) => (between(a, b, c) * between(a, b, d) < 0 && between(c, d, a) * between(c, d, b) < 0)
      || Math.min(off(a, c, d), off(b, c, d), off(c, a, b), off(d, a, b)) < ROUTE_TOUCH;
    const touch = (p, q) => p.some((a, i) => i && q.some((c, j) => j && meet(p[i - 1], a, q[j - 1], c)));

    function outline(self) {
      const x = self[N.my_route_startx], y = self[N.my_route_starty], route = self[N.my_route], now = performance.now();
      const sign = `${x},${y},${route}`;
      let mine = routes.get(self);
      if (!mine || mine.sign !== sign) {
        const points = [[x, y]];
        for (let i = 0; i < window[count](route); i++) points.push([x + window[pointX](route, i), y + window[pointY](route, i) * (y > 300 ? -1 : 1)]);
        mine = { sign, points, touches: new Map() };
        routes.set(self, mine);
      }
      mine.at = now;
      let near = false;
      for (const [man, other] of routes) {
        if (now - other.at > 200) { routes.delete(man); continue; }                // his route is no longer drawn
        if (man === self) continue;
        const known = mine.touches.get(man);
        if (!known || known.other !== other) mine.touches.set(man, { other, yes: touch(mine.points, other.points) });
        near = near || mine.touches.get(man).yes;
      }
      if (!near) return;
      window[colour](0);
      window[fade](self[N.my_route_alpha]);
      mine.points.forEach(([px, py], i) => {
        if (!i) return;
        const [fx, fy] = mine.points[i - 1];
        window[line](Math.round(fx), Math.round(fy), Math.round(px), Math.round(py), ROUTE_WIDE);
        window[disc](Math.round(px), Math.round(py), ROUTE_WIDE / 2, 0);
      });
    }
    const draw = window[key];
    window[key] = function (self) {
      hooks.safe(() => outline(self));
      return draw.apply(this, arguments);
    };
  }


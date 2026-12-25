  // Ball flight as the game does it: drag 0.986, gravity 0.08, lift 0.35 of speed. 20 px = 1 yard.
  // push: how far the wind moves it each tick, by its height.
  function carry(v, push) {
    let x = 0, z = 8, vz = v * 0.35;
    for (let i = 0; i < 400 && z > 1; i++) { v *= 0.986; vz -= 0.08; z += vz; x += v + (push ? push(z) : 0); }
    return x;
  }
  // How much to multiply throw power so a full drag goes 1.15x (arm 1) to 1.5x (arm 10) as far.
  function powerBoost(power) {
    const arm = clamp((power - 0.08) / 0.004, 1, 10), v = power * 100;
    const target = carry(v) * (1.15 + 0.35 * (arm - 1) / 9);
    let lo = v, hi = v * 2;
    for (let i = 0; i < 25; i++) { const mid = (lo + hi) / 2; if (carry(mid) < target) lo = mid; else hi = mid; }
    return lo / v;
  }

  function discover() {
    let N = null;
    const keys = Object.keys(window);
    for (const k of keys) {
      const v = read(window, k);
      if (v && typeof v === 'object' && read(v, 'window') !== v && typeof read(v, 'x_scrim') === 'string') { N = v; break; }
    }
    if (!N && READABLE()) N = readableNames();
    if (!N) return 'name table';
    const missing = NAMES.find((n) => typeof N[n] !== 'string');
    if (missing) return missing;

    // The offense's movement decisions: the only function using the route's end direction and force 0.9.
    let aimKey = null, rushKey = null, lookupKey = null, controllerId = null;
    const lookup = new RegExp(`(\\w+)\\(\\s*\\w+,\\s*\\w+,\\s*(\\d+)\\s*\\)\\.${N.x_scrim}\\b`);
    for (const k of keys) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      if (!aimKey && fn.length === 2 && s.includes(`.${N.my_route_end_dir}`) && s.includes(`.${N.jforce} = 0.9`)) aimKey = k;
      if (!rushKey && fn.length === 2 && ['defensive_cover', 'randyards', 'bouncedist', 'jforce'].every((n) => s.includes(`.${N[n]}`))) rushKey = k;
      if (!lookupKey) { const m = lookup.exec(s); if (m) { lookupKey = m[1]; controllerId = Number(m[2]); } }
      if (aimKey && rushKey && lookupKey) return { N, aimKey, rushKey, lookupKey, controllerId };
    }
    return !aimKey ? 'blocking function' : !rushKey ? 'rush function' : 'instance lookup';
  }

  // The functions that read a point of a player's route (the game follows: start + point).
  function findRouteReaders(N) {
    const reader = (start) => new RegExp(`\\.${start}\\b[\\s)]*,\\s*(?:\\w+\\(\\s*)?(\\w+)\\(\\s*\\w+\\.${N.my_route},\\s*\\w+\\.${N.my_route_point}\\b`);
    const rx = reader(N.my_route_startx), ry = reader(N.my_route_starty);
    let x = null, y = null;
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      if (!x) { const m = rx.exec(s); if (m) x = m[1]; }
      if (!y) { const m = ry.exec(s); if (m) y = m[1]; }
      if (x && y) return { x, y };
    }
    console.warn('[brb] route reader not found, run blocking aims beside the running back');
    return null;
  }

  // Once the ball is carried the game moves everyone with a different function, so blocking
  // has to hook that one too.
  function findCarryMove(N, aimKey) {
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function' || fn.length !== 2 || k === aimKey) continue;
      const s = source(fn);
      if (new RegExp(`\\.${N.jforce} = 0\\.1\\b`).test(s) && s.includes(`.${N.my_route}`) && s.includes(`.${N.position}`)
          && s.includes('0.001')) return k;
    }
    return null;
  }


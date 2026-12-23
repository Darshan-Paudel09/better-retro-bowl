  // What the weather does to a play, shown on the field and in replays: curling gusts blowing over the field and past the ball in the wind, a wet ball that drips,
  // a frosted one that sheds flakes, a splash or a puff where it lands, and snow kicked up by anyone who runs.
  const DROP = 0xffd08a, FLAKE = 0xffffff;         // blue, green, red
  const SPLASH_TIME = 380;                          // ms
  function installWeatherLooks(N, hooks, badges) {
    const mod = window.__brb, S = mod && mod.sprites && mod.sprites(), practice = mod && mod.practice;
    if (!S) { console.warn('[brb] sprites not found: weather only shows as signs'); return; }
    const draw = window[S.draw];
    let splash = null, wasUp = false, blownAt = 0, blown = 0;
    const inReplay = () => !!(mod.replaying && mod.replaying());
    // A gust drifts along with the wind and curls over once in a while. How far along and how far aside it is after s px,
    // when its loops are so big (px), start every so many px and take so many px.
    const curl = (s, size, every, length) => {
      const t = Math.min(1, (((s % every) + every) % every) / length), turn = 2 * Math.PI * t * t * (3 - 2 * t);
      return [s + size * Math.sin(turn), size * (1 - Math.cos(turn))];
    };
    // Curling gusts crossing the whole screen, more and faster in a stronger wind. Drawn once a frame, with the first player.
    // They blow over the field at one speed, whatever the camera does: the same patch of gusts, WIDE by HIGH, again and again.
    const WIDE = 1120, HIGH = 700;
    function wind(self, sky, now) {
      const view = mod.view, force = Number(sky[N.wind]);
      if (now - blownAt < 5 || !(force > 0) || !view) return;
      blown += Math.min(50, now - blownAt) / 1000;             // a pause or a hitch doesn't make them jump
      blownAt = now;
      const angle = Number(sky[N.wind_dir]) * Math.PI / 4, dx = Math.cos(angle), dy = -Math.sin(angle), wrap = (v, size) => ((v % size) + size) % size;
      const long = 26 + force * 2, size = 13 + force * 0.4;
      for (let i = 0; i < 2 + force * 1.2; i++) {
        const gone = blown * (60 + force * 24) * (0.9 + (i % 4) * 0.07), from = gone + i * 57, side = i % 2 ? 1 : -1;
        const left = view.x - 80 + wrap(i * 0.618 * WIDE + gone * dx - view.x, WIDE), top = view.y - 80 + wrap((i * 0.381 + 0.13) * HIGH + gone * dy - view.y, HIGH);
        for (let x = left; x < view.x + view.w + 80; x += WIDE) for (let y = top; y < view.y + view.h + 80; y += HIGH)
        for (let n = 0; n < long; n++) {
          const [along, aside] = curl(from - n * 3, size, 125, 95), on = along - from, off = aside * side + Math.sin((from - n * 3) / 22) * 5, thick = n < long * 0.4 ? 3 : n < long * 0.75 ? 2 : 1;    // thinner toward its tail
          S.fill(self, x + dx * on - dy * off, y + dy * on + dx * off, thick, thick, FLAKE, 1);
        }
      }
    }
    const share = (now, time, i, of) => (now / time + i / of) % 1;       // where one bit is on its way, 0 to 1
    const dot = (self, x, y, size, colour, alpha) => S.fill(self, x - size / 2, y - size / 2, size, size, colour, alpha);
    function onBall(ball, sky, x, y, now) {
      const type = Number(sky[N.type]), wind = Number(sky[N.wind]), flying = (inReplay() ? mod.replayedBall() === 'flying' : ball[N.state] === 3) && ball[N.height] > 1;
      if (wasUp && !flying && type && !(inReplay() ? mod.replayedBall() === 'held' : ball[N.holder] > 0)) splash = { x: ball.x, y: ball.y, at: now };
      wasUp = flying;
      if (splash) {
        const t = (now - splash.at) / SPLASH_TIME;
        if (t >= 1) splash = null;
        else for (let i = -3; i <= 3; i++) dot(ball, splash.x + i * 6 * t, splash.y - Math.sin(t * Math.PI) * (12 - Math.abs(i) * 2), type === 2 ? 3 : 2, type === 2 ? FLAKE : DROP, 1 - t);
      }
      if (!flying) return;
      if (wind > 0 && !badges.steady()) {
        const angle = Number(sky[N.wind_dir]) * Math.PI / 4, dx = Math.cos(angle), dy = -Math.sin(angle), many = 2 + Math.ceil(wind / 2);
        for (let i = 0; i < many; i++) {
          const t = share(now, 620 - wind * 28, i * 0.618, 1), at = (t - 0.5) * (56 + wind * 3), lane = ((i * 7) % 5 - 2) * 6, side = i % 2 ? 1 : -1;
          for (let n = 0; n < 6 + wind / 2; n++) {
            const [along, aside] = curl(at + 14 - n * 3, 5, 200, 32), off = lane + aside * side;
            dot(ball, x + dx * (along - 14) - dy * off, y + dy * (along - 14) + dx * off, 2, FLAKE, Math.sin(t * Math.PI) * 0.75);
          }
        }
      }
      if (type === 1) {
        S.fill(ball, x - 4, y - 3, 4, 2, DROP, 0.9);                            // the shine
        for (let i = 0; i < 4; i++) { const t = share(now, 340, i, 4); S.fill(ball, x - 7 + i * 4, y + 4 + t * 20, 2, 4, DROP, 1 - t); }
      } else if (type === 2) {
        S.fill(ball, x - 5, y - 3, 8, 2, FLAKE, 0.95);                          // the frost
        for (let i = 0; i < 4; i++) { const t = share(now, 480, i, 4); dot(ball, x - 6 + i * 4 + Math.sin(t * 9 + i) * 3, y + 3 + t * 18, 2, FLAKE, 1 - t); }
      }
    }
    // Solid bits that shrink: the game may be in the middle of colouring his shirt, which can't draw anything see-through.
    function atHisFeet(p, sprite, x, y, sy, now) {
      let vx = p[N.hspeed], vy = p[N.vspeed];
      if (inReplay()) {                                        // there he is only moved from spot to spot
        const was = p.brbWas || p;
        if (now - (p.brbSnowAt || 0) < 8) return;
        [vx, vy] = [p.x - was.x, p.y - was.y];
        p.brbWas = { x: p.x, y: p.y };
      }
      const speed = Math.hypot(vx, vy);
      if (!(speed > (inReplay() ? 0.4 : 0.9)) || now - (p.brbSnowAt || 0) < 8) return;
      p.brbSnowAt = now;
      const back = -vx / speed, floor = y + S.feet(sprite) * Math.abs(sy) - 2, id = Number(p.id) || 0;
      for (let i = 0; i < 3; i++) {
        const t = share(now + id * 97, 360, i, 3), size = t < 0.5 ? 3 : 2;
        S.fill(p, x + back * (4 + t * 14) + ((id + i * 5) % 7 - 3), floor - Math.sin(t * Math.PI) * 7, size, size, FLAKE, 1);
      }
    }
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      const sky = self && on('weather') && !practice.active && hooks.safe(() => hooks.weather(), null);
      if (!sky) return draw.apply(this, arguments);
      const now = performance.now();
      if (self[N.anim] >= 0 && sprite === self[N.sprite_index] && !hooks.match()[N.kicking]) hooks.safe(() => wind(self, sky, now));
      if (Number(sky[N.type]) === 2 && self[N.anim] >= 0 && self[N.anim] !== 4 && sprite === self[N.sprite_index]) hooks.safe(() => atHisFeet(self, sprite, x, y, sy, now));
      const result = draw.apply(this, arguments);
      if (alpha === 1 && sx === 2 && self[N.dragdist] !== undefined) hooks.safe(() => { if (self === hooks.ball() && !hooks.match()[N.kicking]) onBall(self, sky, x, y, now); });
      return result;
    };
  }


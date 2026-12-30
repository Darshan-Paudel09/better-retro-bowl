  // What the weather does to a play, shown on the field and in replays: gusts blowing over the field and past the ball in the wind, a wet ball that drips,
  // a frosted one that sheds flakes, a splash or a puff where it lands, and snow kicked up by anyone who runs.
  const DROP = 0xffd08a, FLAKE = 0xffffff, FAINT = 0xc4dcc4;         // blue, green, red
  const PIXEL = 2;                                  // the game draws its art at twice its size
  const SPLASH_TIME = 380;                          // ms
  function installWeatherLooks(N, hooks, badges) {
    const mod = window.__brb, S = mod && mod.sprites && mod.sprites(), practice = mod && mod.practice;
    if (!S) { console.warn('[brb] sprites not found: weather only shows as signs'); return; }
    const draw = window[S.draw];
    let splash = null, wasUp = false, blownAt = 0, blown = 0, pace = 16, drawnFrame = -1;
    const inReplay = () => !!(mod.replaying && mod.replaying());
    const heading = (sky) => { const angle = Number(sky[N.wind_dir]) * Math.PI / 4; return [Math.round(Math.cos(angle)), -Math.round(Math.sin(angle))]; };   // -1, 0 or 1 across and down
    // A line of whole game pixels: straight, or in steps when the wind blows at a slant. x, y is its front, ux and uy where it goes.
    function line(self, x, y, ux, uy, many, colour, alpha) {
      if (ux && uy) { for (let n = 0; n < many; n++) S.fill(self, x - ux * n * PIXEL, y - uy * n * PIXEL, PIXEL, PIXEL, colour, alpha); return; }
      const long = many * PIXEL, back = long - PIXEL;
      S.fill(self, x - (ux > 0 ? back : 0), y - (uy > 0 ? back : 0), ux ? long : PIXEL, uy ? long : PIXEL, colour, alpha);
    }
    // Gusts crossing the whole screen. Their speed is how hard the wind pushes a pass: twice the push, twice as fast. Drawn once a frame, with the first player.
    // They blow over the field at one speed, whatever the camera does: the same patch of gusts, WIDE by HIGH, again and again.
    const FASTEST = 300;                                       // px a second, in the worst wind
    const WIDE = 1120, HIGH = 700, EDGE = 80;                  // EDGE: more than the length of a gust, so none goes while its tail still shows
    function wind(self, sky, now) {
      const view = mod.view, force = windShare(Number(sky[N.wind]));
      if (!(force > 0) || !view || view.frame === drawnFrame) return;
      drawnFrame = view.frame;
      const took = now - blownAt;
      blownAt = now;
      pace = took > 200 ? 16 : pace + (Math.min(50, took) - pace) * 0.1;      // frames never take quite the same time: evened out, or the gusts shake
      blown += pace / 1000;
      const [ux, uy] = heading(sky), slant = ux && uy ? Math.SQRT1_2 : 1, wrap = (v, size) => ((v % size) + size) % size;
      for (let i = 0; i < 15 * force; i++) {
        const gone = blown * FASTEST * force * (0.85 + (i % 4) * 0.1) * slant, side = i % 2 ? PIXEL : -PIXEL;
        const left = view.x - EDGE + wrap(i * 0.618 * WIDE + gone * ux - view.x, WIDE), top = view.y - EDGE + wrap((i * 0.381 + 0.13) * HIGH + gone * uy - view.y, HIGH);
        // A long line, and a short one trailing it a pixel to the side.
        const front = Math.round((4 + (i % 3) * 3 + force * 9) * slant), gap = Math.round(3 * slant), tail = Math.round((4 + (i % 2) * 2) * slant), behind = (front + gap) * PIXEL;
        for (let x = left; x < view.x + view.w + EDGE; x += WIDE) for (let y = top; y < view.y + view.h + EDGE; y += HIGH) {
          line(self, x, y, ux, uy, front, FLAKE, 1);
          line(self, x - ux * behind - (uy ? side : 0), y - uy * behind + (ux && !uy ? side : 0), ux, uy, tail, FAINT, 1);
        }
      }
    }
    const share = (now, time, i, of) => (now / time + i / of) % 1;       // where one bit is on its way, 0 to 1
    const dot = (self, x, y, size, colour, alpha) => S.fill(self, x - size / 2, y - size / 2, size, size, colour, alpha);
    function onBall(ball, sky, x, y, now) {
      const type = Number(sky[N.type]), wind = windShare(Number(sky[N.wind])), flying = (inReplay() ? mod.replayedBall() === 'flying' : ball[N.state] === BALL_IN_AIR) && ball[N.height] > 1;
      if (wasUp && !flying && type && !(inReplay() ? mod.replayedBall() === 'held' : ball[N.holder] > 0)) splash = { x: ball.x, y: ball.y, at: now };
      wasUp = flying;
      if (splash) {
        const t = (now - splash.at) / SPLASH_TIME;
        if (t >= 1) splash = null;
        else for (let i = -3; i <= 3; i++) dot(ball, splash.x + i * 6 * t, splash.y - Math.sin(t * Math.PI) * (12 - Math.abs(i) * 2), type === 2 ? 3 : 2, type === 2 ? FLAKE : DROP, 1 - t);
      }
      if (!flying) return;
      if (wind > 0 && !badges.steady()) {
        const [ux, uy] = heading(sky), slant = ux && uy ? Math.SQRT1_2 : 1, many = Math.ceil(wind * 7);
        for (let i = 0; i < many; i++) {
          const t = share(now, 370 / wind, i * 0.618, 1), at = (t - 0.5) * 80 * slant, lane = ((i * 7) % 5 - 2) * 6 * slant;
          line(ball, x + ux * at - uy * lane, y + uy * at + ux * lane, ux, uy, Math.round((3 + wind * 6) * slant), FLAKE, Math.sin(t * Math.PI) * 0.75);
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


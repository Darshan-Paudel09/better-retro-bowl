  // The other side in practice is the scout team: called PRC, white from helmet to socks, skin too.
  // Its colours are changed where the match keeps them, so every defender picks them up. All of it
  // is in memory only, and leaving practice reloads the page.
  const KIT = ['helmet', 'shirt', 'sleeve', 'pants', 'logo', 'stripe', 'socks1', 'socks2'];
  function scoutKit(N, game) {
    const side = game[N.playerteamindex] === 1 ? 'away' : 'home';   // the kit the defense is given
    const names = [...KIT.map((part) => `col_${part}_${side}`), `col_pants_${side}_b`];
    for (const name of names) {
      const colour = game[N[name]];
      if (Array.isArray(colour)) colour[0] = colour[1] = colour[2] = 1;
    }
  }

  // Facemasks are a fixed grey in the sprites, which no kit colour reaches. The scout team's few mask
  // pixels are drawn once more, with the game's recolouring told to turn that grey into the (white) logo.
  const MASK = 158;
  const NEAR = 12;         // some browsers add a little noise to pixels a page reads; no other colour is this close
  // Joins neighbouring pixels into as few rectangles as possible: [left, top, width, height].
  function joinPixels(pixels) {
    const rows = [], done = [];
    for (const [x, y] of pixels) {                 // they come row by row, left to right
      const last = rows[rows.length - 1];
      if (last && last[1] === y && last[0] + last[2] === x) last[2]++; else rows.push([x, y, 1, 1]);
    }
    for (const row of rows) {
      const above = done.find((d) => d[0] === row[0] && d[2] === row[2] && d[1] + d[3] === row[1]);
      if (above) above[3]++; else done.push(row);
    }
    return done;
  }
  function whiteMasks(N, practice) {
    const S = window.__brb.sprites && window.__brb.sprites();
    let recolour = null;
    const uses = new RegExp(`(\\w+)\\(\\s*global\\.${N.colorLogo},\\s*0\\.5,\\s*0,\\s*0\\s*\\)`);
    for (const k of Object.keys(window)) {
      const m = uses.exec(source(read(window, k)));
      if (m) { recolour = m[1]; break; }
    }
    if (!S || !N.colorLogo || !recolour) { console.warn('[brb] facemasks keep their colour'); return; }
    const cache = new Map();
    const maskOf = (sprite, frame) => {
      const id = `${sprite}:${Math.floor(frame)}`;
      if (!cache.has(id)) {
        const spots = [];
        let loaded = false;
        try {
          const p = S.pixels(sprite, frame);
          for (let i = 0; i < p.data.length; i += 4) {
            if (p.data[i + 3] > 0) loaded = true;
            if ([0, 1, 2].every((c) => Math.abs(p.data[i + c] - MASK) <= NEAR)) spots.push([p.x + i / 4 % p.w, p.y + Math.floor(i / 4 / p.w)]);
          }
        } catch (e) { /* unreadable art: leave the masks alone */ loaded = true; }
        if (!loaded) return spots;                 // the art is still loading: look again next frame
        if (!cache.size) {                         // read the art of the other player sprites now, not mid-play
          for (let near = sprite - 15; near <= sprite + 15; near++) try { S.pixels(near, 0); } catch (e) { /* no such sprite */ }
        }
        cache.set(id, joinPixels(spots));
      }
      return cache.get(id);
    };
    const whole = window[S.draw];
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      const result = whole.apply(this, arguments);
      if (!practice.active || !self || self[N.offense] !== false || sprite !== self[N.sprite_index] || angle) return result;
      const spots = maskOf(sprite, frame);
      if (!spots.length) return result;
      const logo = window.global[N.colorLogo], set = window[recolour];
      set(logo, MASK / 255, MASK / 255, MASK / 255);
      for (const [left, top, w, h] of spots) S.part(self, sprite, frame, left, top, w, h, x, y, sx, sy, alpha, 0.3 / Math.max(w, h));
      set(logo, 0.5, 0, 0);
      return result;
    };
  }


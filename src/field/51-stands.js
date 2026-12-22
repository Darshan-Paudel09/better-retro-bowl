  // Above the crowd the game has nothing, which left a black block when the camera pulls back for a very long throw.
  // Stack more rows of the same crowd up there, getting darker toward the top.
  const TIER = 64, TIERS = 5;                 // px one more copy of the crowd adds, and the most copies
  const DARK_FROM = 10, DARK_TO = 250, DARKEST = 0.92, BAND = 8;   // px above the crowd where it starts and ends getting dark, in steps this tall
  function installStands() {
    const S = window.__brb && window.__brb.sprites && window.__brb.sprites();
    if (!S) { console.warn('[brb] stands not found, long throws show black above the crowd'); return; }
    const draw = window[S.draw], known = new Map();
    let rows = 0;                               // copies drawn since the last shading
    const isCrowd = (sprite) => {
      if (!known.has(sprite)) try { const [w, h] = S.size(sprite); known.set(sprite, w === 1300 && h === 33); } catch (e) { return false; }   // not loaded yet
      return known.get(sprite);
    };
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      const view = window.__brb.view;
      if (y === 0 && x === 0 && sx === 2 && view && view.y < -1 && isCrowd(sprite)) {
        try {
          // The game is in the middle of colouring the shirts, so these get the team's colours too. Top row first: each covers the ledge of the one behind it.
          const tiers = rows = Math.min(TIERS, Math.ceil(-view.y / TIER));
          for (let i = tiers; i > 0; i--) {
            const left = -i * 208;            // or the same fan sits in the same column all the way up
            draw.call(this, self, sprite, frame, left, -i * TIER, sx, sy, angle, colour, alpha);
            draw.call(this, self, sprite, frame, left + 2600, -i * TIER, sx, sy, angle, colour, alpha);
          }
          window.__brb.stands = true;           // the plain black cover (src/menu/74-badges.js) can go
        } catch (e) { known.set(sprite, false); rows = 0; window.__brb.stands = false; console.warn('[brb] could not draw the stands', e); }
      }
      return draw.apply(this, arguments);
    };
    // The shirt colouring can't draw anything see-through, so the shading waits until the game is done with the field.
    // Found by its code: it draws one of three crowd pictures at 0, 0. (The pictures themselves aren't loaded yet here.)
    const crowd = (frame, sprite) => `\\b${S.draw.replace(/\$/g, '\\$')}\\(\\s*\\w+,\\s*${sprite},\\s*${frame},\\s*0,\\s*0,\\s*2,\\s*2,`;
    const call = new RegExp(`${crowd(0, '(\\d+)')}[^]*${crowd(2, '\\1')}`);
    for (const k of Object.keys(window)) {
      const field = read(window, k), found = typeof field === 'function' && call.test(source(field));
      if (!found) continue;
      window[k] = function (self) {
        const result = field.apply(this, arguments);
        if (rows) try {
          const view = window.__brb.view;
          for (let up = DARK_FROM; up < rows * TIER; up += BAND) {
            S.fill(self, view.x - 20, -up - BAND, view.w + 40, BAND, 0, clamp((up - DARK_FROM) / (DARK_TO - DARK_FROM), 0, 1) * DARKEST);
          }
        } catch (e) { console.warn('[brb] could not shade the stands', e); }
        rows = 0;
        return result;
      };
      return;
    }
    console.warn('[brb] field drawing not found, the extra stands are not shaded');
  }


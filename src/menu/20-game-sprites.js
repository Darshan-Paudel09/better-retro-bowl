  // How the game draws sprites, for the parts of the mod that change how players look. null if not found.
  let sprites = null, warnedSprites = false;
  window.__brb.sprites = () => {
    if (sprites) return sprites;
    try {
      const fns = [];
      for (const k of Object.keys(window)) {
        let fn;
        try { fn = window[k]; } catch (e) { continue; }
        if (typeof fn === 'function' && (fn.length === 10 || fn.length === 13)) fns.push([k, fn.length, Function.prototype.toString.call(fn)]);
      }
      // Ads and other scripts on the page can have a function that looks like one of these, so take the pair that fits.
      let draw, part, partSource, table, find;
      for (const [name, n, s] of fns) {
        if (n !== 10 || !/min\(1(\.0)?,/.test(s) || !/~~\w+\.\w+/.test(s)) continue;
        const m = /= (\w+)\.(\w+)\(\w+\)/.exec(s);
        const other = m && window[m[1]] && typeof window[m[1]][m[2]] === 'function' && fns.find(([, k, t]) => k === 13 && t.includes(`${m[1]}.${m[2]}(`) && /~~\w+\.\w+/.test(t));
        if (other) { draw = name; [, table, find] = m; [part, , partSource] = other; break; }
      }
      if (typeof window.gml_Script_s_qb_run === 'function') {                         // builds that keep the real names
        draw = 'draw_sprite_ext'; part = 'draw_sprite_part_ext';
        partSource = Function.prototype.toString.call(window[part]);
        [, table, find] = /=\s*(\w+)\.(\w+)\(\w+\)/.exec(partSource);
      }
      const [, inner, frames] = /(\w+)\(\s*\w+\.(\w+)\[/.exec(partSource);
      const cut = Function.prototype.toString.call(window[inner]);
      const image = (/\.(\w+)\.complete/.exec(cut) || /if\s*\(!\w+\.(\w+)\)/.exec(cut))[1];
      const [offX, offY] = [...cut.matchAll(/<\s*\w+\.(\w+)\)/g)].map((m) => m[1]);
      const [w, h] = [...cut.matchAll(/>\s*\(?\s*\w+\.(\w+)\s*-/g)].map((m) => m[1]);
      const get = (id) => window[table][find](id);
      let origin = null, white = null;
      const findOrigin = (s) => {
        for (const k in s) {
          const m = typeof s[k] === 'function' && new RegExp(`this\\.${frames}\\[\\w+\\],\\s*this\\.(\\w+),\\s*this\\.(\\w+),`).exec(Function.prototype.toString.call(s[k]));
          if (m) return [m[1], m[2]];
        }
        return null;
      };
      const sheets = new Map();                      // art image -> a copy that is quick to read from
      const frameOf = (id, n) => { const all = get(id)[frames]; return all[((Math.floor(n) % all.length) + all.length) % all.length]; };
      sprites = {
        draw,                                        // name of (self, sprite, frame, x, y, xscale, yscale, angle, colour, alpha)
        pixels(id, n) {                              // one frame's pixels, and where they sit in the sprite
          const f = frameOf(id, n), art = f[image];
          if (!sheets.has(art)) {
            if (art.complete === false) return { x: 0, y: 0, w: 0, h: 0, data: [] };   // still loading
            const c = document.createElement('canvas');
            c.width = art.naturalWidth || art.width;
            c.height = art.naturalHeight || art.height;
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(art, 0, 0);
            sheets.set(art, g);
          }
          return { x: f[offX], y: f[offY], w: f[w], h: f[h], data: sheets.get(art).getImageData(f.x, f.y, f[w], f[h]).data };
        },
        height: (id) => get(id).height,
        size: (id) => { const s = get(id); return [s.width, s.height]; },
        count: (id) => get(id)[frames].length,
        // A plain rectangle of one colour, made from a pixel of any sprite that has a white one.
        fill(self, x, y, w, h, colour, alpha) {
          if (!white) {
            for (let id = 0; id < 400 && !white; id++) {
              let p; try { p = get(id)[frames].length === 11 ? this.pixels(id, 10) : null; } catch (e) { continue; }
              if (p) for (let i = 0; i < p.data.length && !white; i += 4) if (p.data[i] > 250 && p.data[i + 1] > 250 && p.data[i + 2] > 250 && p.data[i + 3] > 250) white = [id, 10, p.x + i / 4 % p.w, p.y + Math.floor(i / 4 / p.w)];
            }
            if (!white) return;
          }
          window[part](self, white[0], white[1], white[2], white[3], 1, 1, x, y, w, h, colour, alpha);
        },
        feet: (id) => { const s = get(id); if (!origin) origin = findOrigin(s); return s.height - s[origin[1]]; },   // rows from the point it is drawn at to its bottom
        // One pixel of a sprite, stretched over a w by h block at x, y. It keeps the pixel's team colour.
        block(self, id, n, left, top, x, y, w, h, alpha) {
          window[part](self, id, Math.floor(n), left, top, 1, 1, x, y, w, h, 0xffffff, alpha);
        },
        // Draws part of a sprite where that part would be if the whole were drawn at x, y.
        // grow: how much larger to draw it, as a share, around the same middle.
        part(self, id, n, left, top, width, height, x, y, sx, sy, alpha, grow = 0) {
          const s = get(id);
          if (!origin) origin = findOrigin(s);
          const wide = width === null ? s.width : width;
          window[part](self, id, Math.floor(n), left, top, wide, height,
            x + (left - s[origin[0]] - wide * grow / 2) * sx, y + (top - s[origin[1]] - height * grow / 2) * sy,
            sx * (1 + grow), sy * (1 + grow), 0xffffff, alpha);
        },
      };
    } catch (e) { if (!warnedSprites) console.warn('[brb] sprite drawing not found', e); warnedSprites = true; }
    return sprites;
  };

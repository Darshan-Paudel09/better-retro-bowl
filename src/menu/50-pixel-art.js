  // ----- pixel art: a 5x7 font, so the mod's screens look like the game's -------------
  const GLYPHS = {
    A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f',
    F: '1f10101e101010', G: '0e11101713110f', H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c',
    K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11191513111111', O: '0e11111111110e',
    P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404',
    U: '1111111111110e', V: '11111111110a04', W: '11111115151b11', X: '11110a040a1111', Y: '11110a04040404',
    Z: '1f01020408101f', i: '04000c0404040e', ',': '00000000000408',
    0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202',
    5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
    '+': '0004041f040400', '<': '02040810080402', '>': '08040201020408', '*': '04041f0e0a1100', '.': '00000000000404', ':': '00040000000400', '-': '0000001f000000',
  };
  const BLUE = '#2c68ff', WHITE = '#fff', RED = '#d61f26', NAVY = '#26317a', SHADOW = '#2a2a3a';
  const textWidth = (text, scale) => (text.length * 6 - 1) * scale;
  function write(g, text, x, y, scale, color) {
    g.fillStyle = color;
    for (const ch of text) {
      const rows = GLYPHS[ch];
      if (rows) {
        for (let r = 0; r < 7; r++) {
          const bits = parseInt(rows.substr(r * 2, 2), 16);
          for (let c = 0; c < 5; c++) if (bits & (16 >> c)) g.fillRect(x + c * scale, y + r * scale, scale, scale);
        }
      }
      x += 6 * scale;
    }
  }
  function box(g, x, y, w, h, fill, label) {
    const shape = (color, dx, dy, i) => {             // a rectangle with its corner pixels cut off
      g.fillStyle = color;
      g.fillRect(x + dx + i + 1, y + dy + i, w - 2 * i - 2, h - 2 * i);
      g.fillRect(x + dx + i, y + dy + i + 1, w - 2 * i, h - 2 * i - 2);
    };
    shape(SHADOW, -2, 2, 0);
    shape(WHITE, 0, 0, 0);
    shape(fill, 0, 0, 2);
    if (label) write(g, label, Math.round(x + (w - textWidth(label, 1)) / 2), Math.round(y + (h - 7) / 2), 1, WHITE);
  }
  function surface(w, h, css) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.style.cssText = 'position:fixed;z-index:2147483647;display:none;image-rendering:pixelated;touch-action:none;' + css;
    document.body.append(c);
    return c;
  }

  // The game's font and star art, read at run time from the game this page already loaded.
  // Nothing of the game's is shipped with the mod. Until it arrives, the mod's own font is used.
  const art = { fonts: {}, stars: null, credit: null };
  async function loadArt(redraw) {
    try {
      const script = document.querySelector('script[src*="RetroBowl.js"]');
      const src = await (await fetch(script.src)).text();
      const entries = [...src.matchAll(/\{\s*x:\s*(\d+),\s*y:\s*(\d+),((?:\s*\w+:\s*\d+,){8})\s*\w+:\s*(\d+),?\s*\}/g)]
        .map((m) => ({ x: +m[1], y: +m[2], size: m[3].match(/\d+(?=,)/g).map(Number), page: +m[4] }));
      const names = JSON.parse(src.match(/\[\s*"RetroBowl_texture_0\.png"[^\]]*?"\s*(?=,?\s*\])/)[0] + ']');
      const images = {};
      const image = (n) => images[n] || (images[n] = new Promise((done, fail) => {
        const img = new Image();
        img.onload = () => done(img);
        img.onerror = fail;
        img.src = new URL(names[n], script.src).href;
      }));
      const glyph = /\w+:\s*(\d+),\s*\w+:\s*"(?:\\.|[^"\\])*",\s*x:\s*(\d+),\s*y:\s*(\d+),\s*\w+:\s*(\d+),\s*\w+:\s*(\d+),\s*shift:\s*(\d+),\s*offset:\s*(-?\d+)/g;
      for (const name of ['fnt_tecmo', 'fnt_tecmo_small']) {
        const from = src.indexOf(`"${name}"`), to = src.indexOf('"fnt_', from + name.length + 2);
        const block = src.slice(from, to > 0 ? to : from + 60000);
        const sheet = entries[+block.match(/(\d+),\s*scaleX/)[1]];
        const font = { img: await image(sheet.page), sheet, glyphs: {}, top: 0 };
        for (const m of block.matchAll(glyph)) {
          font.glyphs[String.fromCharCode(+m[1])] = { x: +m[2], y: +m[3], w: +m[4], h: +m[5], shift: +m[6], offset: +m[7] };
        }
        // How far down its cell a capital starts, so text can be placed by the top of its letters.
        const H = font.glyphs.H, c = surface(H.w, H.h, ''), g = c.getContext('2d');
        g.drawImage(font.img, sheet.x + H.x, sheet.y + H.y, H.w, H.h, 0, 0, H.w, H.h);
        const alpha = g.getImageData(0, 0, H.w, H.h).data;
        font.top = Math.max(0, Math.floor(alpha.findIndex((v, i) => i % 4 === 3 && v > 0) / 4 / H.w));
        c.remove();
        art.fonts[name] = font;
      }
      for (const [name, sprite] of [['stars', '"spr_star"'], ['credit', '"spr_credit"']]) {
        const at = src.indexOf(sprite), frame = entries[+src.slice(at, at + 600).match(/\[\s*(\d+)/)[1]];
        art[name] = { img: await image(frame.page), frame };
      }
      redraw();
    } catch (e) { console.warn('[brb] could not read the game art, using the plain font', e); }
  }

  const scratch = document.createElement('canvas');
  function tinted(img, sx, sy, w, h, color) {
    scratch.width = w;
    scratch.height = h;
    const g = scratch.getContext('2d');
    g.drawImage(img, sx, sy, w, h, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    return scratch;
  }
  // Like the game: titles in one font, everything smaller in its little brother, both with doubled pixels.
  const fontFor = (scale) => (scale === 1 ? [art.fonts.fnt_tecmo_small, 2] : [art.fonts.fnt_tecmo, scale]);
  const measure = (str, scale) => {
    const [font, size] = fontFor(scale);
    return font ? size * [...str].reduce((n, ch) => n + (font.glyphs[ch] ? font.glyphs[ch].shift : 0), 0) : textWidth(str, 2 * scale);
  };
  // Draw text with the top of its capitals at y. align: 0 from x, 0.5 centred on x, 1 ending at x.
  function text(g, str, x, y, align = 0, scale = 1, color = WHITE) {
    let pen = Math.round(x - measure(str, scale) * align);
    const [font, size] = fontFor(scale);
    if (!font) return write(g, str, pen, y, 2 * scale, color);
    for (const ch of str) {
      const c = font.glyphs[ch];
      if (!c) continue;
      const [img, sx, sy] = color === WHITE ? [font.img, font.sheet.x + c.x, font.sheet.y + c.y]
        : [tinted(font.img, font.sheet.x + c.x, font.sheet.y + c.y, c.w, c.h, color), 0, 0];
      g.imageSmoothingEnabled = false;
      if (ch !== ' ') g.drawImage(img, sx, sy, c.w, c.h,
        pen + c.offset * size, y - font.top * size, c.w * size, c.h * size);
      pen += c.shift * size;
    }
  }
  // Text with the game's coaching credit in it, wherever there is a $. Without the game's art it says CC.
  function creditText(g, str, x, y, align = 0, color = WHITE) {
    const parts = str.split('$'), coin = art.credit, wide = coin ? coin.frame.size[0] * 2 + 6 : measure('CC', 1);
    let pen = Math.round(x - (parts.reduce((sum, part) => sum + measure(part, 1), 0) + wide * (parts.length - 1)) * align);
    parts.forEach((part, i) => {
      text(g, part, pen, y, 0, 1, color);
      pen += measure(part, 1);
      if (i === parts.length - 1) return;
      if (coin) { const { x: sx, y: sy, size: [w, h] } = coin.frame; g.imageSmoothingEnabled = false; g.drawImage(coin.img, sx, sy, w, h, pen + 2, y - 2, w * 2, h * 2); } else text(g, 'CC', pen, y, 0, 1, color);
      pen += wide;
    });
  }
  // The game's button, to the pixel (one of its pixels is 2 here): a white outline with stepped corners, and the same
  // shape in dark gray behind it, a little down and to the left. Its usual size is 148 by 68.
  function stepped(g, color, x, y, w, h, cut) {          // cut: how much is off each corner
    g.fillStyle = color;
    for (let i = 0; i <= cut; i += 2) g.fillRect(x + cut - i, y + i, w - 2 * (cut - i), h - 2 * i);
  }
  function button(g, [x, y, w, h], fill, label) {
    stepped(g, '#363636', x, y + 6, w - 2, h - 6, 4);
    stepped(g, WHITE, x + 4, y, w - 4, h - 4, 4);
    stepped(g, fill, x + 8, y + 4, w - 12, h - 12, 2);
    if (label) text(g, label, x + w / 2 + 2, y + 2 * Math.ceil((h - 18) / 4), 0.5);
  }
  // The game's little i. It has no shadow.
  function infoButton(g, [x, y]) {
    stepped(g, WHITE, x, y, 32, 32, 4);
    stepped(g, BLUE, x + 4, y + 4, 24, 24, 2);
    g.fillStyle = WHITE;
    for (const [dx, dy, w, h] of [[14, 8, 4, 4], [12, 14, 6, 2], [14, 16, 4, 8]]) g.fillRect(x + dx, y + dy, w, h);
  }


  // The game leaks: a new drawing layer for every depth a player passes through, and a hole in a list for everything
  // it removes. It walks through all of it several times a frame, so it gets slower the longer you play.
  // Clean both up between frames.
  function installTidy() {
    const W = '(\\w+)';
    let k = null, list = null;
    for (const name of Object.keys(window)) {
      const o = read(window, name);
      if (!o || typeof o !== 'object' || o === window) continue;
      let keys; try { keys = Object.keys(o).concat(Object.keys(Object.getPrototypeOf(o) || {})); } catch (e) { continue; }
      for (const key of keys) {
        const fn = read(o, key);
        if (typeof fn !== 'function') continue;
        // "make a layer for this depth": var a = new L(); a.id = ...; a.depth = d; a.dynamic = true; room.layers.add(a)
        const m = new RegExp(`var ${W} = new \\w+\\(\\);\\s*\\1\\.\\w+ = [^;]+;\\s*\\1\\.\\w+ = \\w+;\\s*\\1\\.${W} = true;\\s*${W}\\.${W}\\.\\w+\\(\\1\\)`).exec(source(fn));
        if (m) { k = { dynamic: m[2], room: m[3], layers: m[4] }; break; }
      }
      if (k) break;
    }
    if (!k) { console.warn('[brb] drawing layers not found: the game may slow down over time'); return; }
    // An item list: "next free slot" names its two arrays, and "add" names its counter.
    function learn(items) {
      for (const key in items) {
        const s = typeof items[key] === 'function' ? source(items[key]) : '';
        const m = /if \(this\.(\w+)\.length == 0\)\s*\{?\s*return this\.(\w+)\.length;?\s*\}?\s*return this\.\1\.pop\(\)/.exec(s);
        if (m) return { free: m[1], slots: m[2] };
      }
      return null;
    }
    const itemsOf = (layer) => Object.keys(layer).map((key) => layer[key]).find((v) => v && typeof v === 'object' && Array.isArray(v[list.free]) && Array.isArray(v[list.slots]));
    function tidy() {
      const room = read(window, k.room), layers = room && room[k.layers];
      if (!layers) return;
      const all = Object.keys(layers).map((key) => layers[key]).find(Array.isArray);
      if (!all || !all.length) return;
      if (!list) for (const v of Object.values(all.find(Boolean) || {})) if (v && typeof v === 'object' && (list = learn(v))) break;
      if (!list) return;
      for (let i = all.length - 1; i >= 0; i--) {
        const items = all[i] && itemsOf(all[i]);
        if (!items) continue;
        const slots = items[list.slots];
        if (items[list.free].length) {
          let n = 0;
          for (const item of slots) if (item !== null && item !== undefined) slots[n++] = item;
          slots.length = n;
          items[list.free] = [];
          items.length = n;
        }
        if (all[i][k.dynamic] === true && !slots.length) {
          for (const key of Object.keys(layers)) if (key !== 'length' && layers[key] === all.length) layers[key]--;   // its counter
          all.splice(i, 1);
          layers.length = all.length;
        }
      }
    }
    setInterval(() => { try { tidy(); } catch (e) { /* try again next time */ } }, 1000);
    console.log('[brb] drawing cleanup installed');
  }


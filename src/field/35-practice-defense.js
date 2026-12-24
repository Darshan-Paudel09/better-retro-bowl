  const NO_DEFENSE = 1, SEVEN = 2;
  const POS_LINEBACKER = 7, POS_CORNER = 8;
  const BLITZ_CHANCE = 0.3;      // share of 7 on 7 plays
  const DOUBLE_BLITZ = 0.3;      // share of those with two linebackers
  // The game's number for a kind of object or a screen, from its own lists of them.
  function listed(name, least = 50) {
    for (const k of Object.keys(window)) {
      const holder = read(window, k);
      if (!holder || typeof holder !== 'object' || holder.window === holder) continue;
      let lists = [];
      try { lists = Object.values(holder); } catch (e) { continue; }
      for (const list of lists) {
        if (!Array.isArray(list) || list.length < least || !list[0] || typeof list[0] !== 'object') continue;
        const at = list.findIndex((o) => o && typeof o === 'object' && Object.values(o).includes(name));
        if (at >= 0) return at;
      }
    }
    return -1;
  }
  function playerRemover(N, practice) {
    let all, playerId, destroy, shadow;
    const noteId = listed('obj_notification');
    const boxId = listed('obj_messagebox');       // the game's own message box, for hiding buttons under it
    for (const k of Object.keys(window)) {
      const s = source(read(window, k));
      if (!s.includes('"s_destroy_match_objects"')) continue;
      [, all, playerId] = /= (\w+)\(\s*(\d+)\s*\)/.exec(s) || [];
      if (all && window.__brb) window.__brb.boxOpen = () => {
        try {
          const up = (id) => Object.keys(window[all](id) || {}).length;
          // NEW RECORD and the like count as message boxes too. In a match they only sit in a corner, so they hide nothing.
          return up(boxId) > (noteId >= 0 && window.__brb.roomName && window.__brb.roomName() === 'rm_match' ? up(noteId) : 0);
        } catch (e) { return false; }
      };
      [, destroy] = /(\w+)\(\s*\w+,\s*\d+\s*\)/.exec(s) || [];
      [, shadow] = new RegExp(`(\\w+)\\(\\s*\\w+\\.${N.my_shadow}\\s*\\)`).exec(s) || [];
      break;
    }
    if (!all || !destroy) console.warn('[brb] players can not be removed: practice always has a full defense');
    // The function that lines up one offensive player and picks his route.
    const lineUp = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 2 && source(fn).includes('"route_fb_flat2"');
    });
    if (!lineUp || !N.te_blocking) console.warn('[brb] routes not found: tight ends may stay in to block in 7 on 7');
    // A tight end blocks when a running back lines up on his side. Line him up again as if none did.
    function sendOut(end, players) {
      if (!lineUp || !N.te_blocking || !end[N.te_blocking]) return;
      const backs = players.filter((p) => p[N.offense] !== false && p[N.position] === POS_RB);
      backs.forEach((p) => { p[N.position] = 0; });
      try { end[N.te_blocking] = false; window[lineUp](end, end); } finally { backs.forEach((p) => { p[N.position] = POS_RB; }); }
    }
    return () => {
      practice.blitzers = new Set();
      if (!all || !destroy || !practice.defense) return;
      const inLine = (p) => (p[N.offense] === false ? p[N.position] === POS_LINE_RUSHER : p[N.inum] >= 4 && p[N.inum] <= 7);
      const players = Object.values(window[all](Number(playerId))).filter(Boolean);
      if (practice.defense === SEVEN) {
        players.filter((p) => p[N.offense] !== false && (p[N.inum] === 8 || p[N.inum] === 10)).forEach((end) => sendOut(end, players));
        const backers = players.filter((p) => p[N.offense] === false && p[N.position] === POS_LINEBACKER);
        const count = Math.random() < BLITZ_CHANCE ? (Math.random() < DOUBLE_BLITZ ? 2 : 1) : 0;
        while (backers.length && practice.blitzers.size < count) practice.blitzers.add(backers.splice(Math.floor(Math.random() * backers.length), 1)[0]);
      }
      for (const p of players) {
        if (practice.defense === NO_DEFENSE ? p[N.offense] !== false : !inLine(p)) {
          // Linebackers without a man blitz. In 7 on 7 they cover the nearest receiver, like a cornerback.
          if (practice.defense === SEVEN && !practice.blitzers.has(p) && p[N.offense] === false && p[N.position] === POS_LINEBACKER) p[N.position] = POS_CORNER;
          continue;
        }
        try { if (shadow) window[shadow](p[N.my_shadow]); } catch (e) { /* it had none */ }
        window[destroy](p);
      }
      // The game's linemen can only block line rushers, so a blitzer becomes one.
      for (const p of practice.blitzers) p[N.position] = POS_LINE_RUSHER;
    };
  }


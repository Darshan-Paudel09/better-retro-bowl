  // The XP a player or coach earned is counted up on his page one point a frame: 1000 XP takes 17 seconds. This adds a
  // share of what is left each frame, so any amount takes about 2. Every level still stops for its upgrade.
  const COUNT_SHARE = 20;

  function installQuickLevels(N, hooks, team) {
    let key = '';
    for (const k of Object.keys(window)) {
      const fn = read(window, k), s = typeof fn === 'function' && fn.length === 2 ? source(fn) : '';
      const first = s.includes('"xp_gain"') && s.includes('"ui_XPLevel"') && s.includes(`.${N.target}`) && new RegExp(`^function[^{]*[\\s{]*[^;]*\\.${N.text} = (\\w+)\\(\\s*\\w+,\\s*\\w+\\s*\\);`).exec(s);
      if (first) { key = first[1]; break; }                        // both pages write your credits first, right before they count
    }
    if (!key || !hooks.set || !team.read) { console.warn('[brb] XP counter not found: it runs at its own speed'); return; }
    const credits = window[key], get = (map, name) => Number(window[team.read](map, name)) || 0;
    window[key] = function (self) {
      hooks.safe(() => {
        const map = self && self[N.pmap], target = self && Number(self[N.target]);
        if (!(map >= 0) || !(target > 0) || !['rm_profile_player', 'rm_profile_staff'].includes(window.__brb.roomName())) return;
        const left = get(map, 'xp_gain'), xp = get(map, 'xp'), more = Math.min(Math.ceil(left / COUNT_SHARE), left - 1, target - xp - 1);      // the last point, and the one for a level, are the game's
        if (!(more > 0)) return;
        window[hooks.set](map, 'xp_gain', left - more);
        window[hooks.set](map, 'xp', xp + more);
      });
      return credits.apply(this, arguments);
    };
  }


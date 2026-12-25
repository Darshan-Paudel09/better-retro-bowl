  // A bug in the game: with one healthy tight end it can line him up in both tight end spots. Always on.
  // He keeps the spot that runs a route, and the other spot goes to a player with no name, like any empty spot.
  function installOneOfEach(N) {
    const key = named(BY_NAME.setUpPlayer) || Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 2 && source(fn).includes('"strenth"');
    });                                    // gives each player on the field his name and ratings
    const original = key && window[key];
    const [, pick] = (findStarter() && [0, findStarter()]) || (key && new RegExp(`\\.${N.pmap} = (\\w+)\\(\\w+,\\s*\\w+,\\s*10,\\s*1\\)`).exec(source(original))) || [];   // finds him on the roster
    if (!pick || !N.pos_name) { console.warn('[brb] roster not found: an only tight end can line up twice'); return key; }
    let lined = [];                        // the offense so far this play: { p, position, other }
    window[key] = function (p, other) {
      const position = p[N.position];
      const result = original.apply(this, arguments);
      try {
        if (p[N.offense] === false) return result;
        if (p[N.inum] === 1) lined = [];
        const twin = p[N.pmap] >= 0 && lined.find((l) => l.p !== p && l.p[N.pmap] === p[N.pmap]);
        lined.push({ p, position, other });
        if (twin) nobody(twin.p[N.te_blocking] && !p[N.te_blocking] ? twin : lined[lined.length - 1]);
      } catch (e) { console.warn('[brb] could not check for a player lined up twice', e); }
      return result;
    };
    return key;                            // for the playbook, which changes the same function
    function nobody({ p, position, other }) {
      const now = p[N.position], real = window[pick];
      window[pick] = () => -4;             // the game's "nobody"
      try {
        p[N.pos_name] = p[N.pos_name2] = p[N.pos_name3] = '';
        p[N.position] = position;
        original(p, other);
      } finally { window[pick] = real; p[N.position] = now; }
    }
  }


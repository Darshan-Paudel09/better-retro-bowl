  // My plays: up to three plays you design (see src/menu/73-my-plays.js). Your coaches and QB unlock them, and each
  // can be called once per game. Ratings are in half stars, as the game keeps them: 8 is 4 stars, 10 is 5.
  const UNLOCKS = [{ oc: 8 }, { qb: 8 }, { oc: 10, qb: 10 }];
  const OFFENSE_COACH = 102, PLAY_ON = 0;              // the ball before the snap
  const RUNS = ['dive', 'offtackle', 'sweep', 'stretch'];
  const TREE = ['flat', 'slant', 'quickout', 'drag', 'hitch', 'curl', 'comeback', 'out', 'dig', 'cross', 'post', 'corner', 'go', 'bubble'];

  // What a player can be asked to do from where he lines up.
  function choices(f, job) {
    const back = f[job][0] >= 60;
    if (job === 'RB') return f.out ? TREE : ['flat', 'swing', 'wheel', 'check', ...RUNS.filter((r) => r !== 'stretch' || f.RB[1])];
    if (back) return ['flat', 'swing', 'wheel', 'check', 'drag', 'go', 'lead', 'leadout', ...(f.ball === job ? ['dive', 'sweep'] : [])];
    return [...TREE, 'block'];
  }

  // The game's own functions for these, found before the mod wraps any of them.
  function findTeam(N) {
    const wanted = {
      setUp: null,                                                                                // sets up a play
      coach: new RegExp(`\\.${N.pmap} = (\\w+)\\(\\w+,\\s*\\w+,\\s*${OFFENSE_COACH}\\)`),          // (self, other, job)
      starter: new RegExp(`\\.${N.pmap} = (\\w+)\\(\\w+,\\s*\\w+,\\s*10,\\s*1\\)`),               // (self, other, position, nth)
      sprite: new RegExp(`,\\s*(\\d+),\\s*\\w+\\(\\w+\\.${N.pmap},\\s*"rating"\\)`),              // the star rating picture
      read: null,                                                                                 // reads a player's record
    };
    const team = {}, sources = [], popups = {};
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      sources.push(s);
      for (const [, id] of s.matchAll(/"PopUps",\s*(\d+)/g)) popups[id] = (popups[id] || 0) + 1;
      if (s.includes('"s_set_up_play: difficulty')) team.setUp = k;
      if (fn.length === 2 && s.includes('is not a valid map reference')) team.read = team.read || k;
      for (const name of ['coach', 'starter', 'sprite']) if (!team[name]) { const m = wanted[name].exec(s); if (m) team[name] = m[1]; }
    }
    team.starter = findStarter() || team.starter;
    const stars = new RegExp(`,\\s*${team.sprite},\\s*(\\w+)\\(\\w+,\\s*\\w+,\\s*\\w+\\.${N.pmap}\\)`);
    for (const s of sources) { const m = stars.exec(s); if (m) { team.stars = m[1]; break; } }
    // What the game's question boxes are made of (4th down or punt, and so on): their most common parts.
    team.popups = Object.keys(popups).sort((a, b) => popups[b] - popups[a]).slice(0, 4).map(Number);
    return team;
  }

  function installMyPlays(N, inst, controllerId, team) {
    const book = window.__brb && window.__brb.playbook, practice = window.__brb && window.__brb.practice;
    const lost = ['setUp', 'coach', 'starter', 'read', 'stars'].find((name) => !team[name]);
    if (!book || lost) { console.warn('[brb] my plays is unavailable:', lost || 'no playbook'); return; }
    book.choices = (formation, job) => choices(FORMATIONS[formation], job);
    book.unlocks = UNLOCKS;
    // Your coordinator's and starting QB's ratings, or null with no career loaded or nobody in the job.
    book.ratings = () => {
      const me = {}, found = { oc: null, qb: null };
      try { const c = window[team.coach](me, me, OFFENSE_COACH); if (c !== -4 && c !== undefined) found.oc = Math.floor(window[team.read](c, 'rating')); } catch (e) { /* no career yet */ }
      try { const q = window[team.starter](me, me, POS_QB, 1, window.__brb.gameNow()[N.roster]); if (q !== -4 && q !== undefined) found.qb = Math.floor(window[team.stars](me, me, q)); } catch (e) { /* no career yet */ }
      return found;
    };
    book.unlocked = (n, { oc, qb } = book.ratings()) => oc >= (UNLOCKS[n].oc || 0) && qb >= (UNLOCKS[n].qb || 0);
    // A saved play that still makes sense (the lists above can change between versions).
    book.valid = (p) => !!p && !!FORMATIONS[p.formation] && Array.isArray(p.routes) && p.routes.length === FIVE.length
      && p.routes.every((r, i) => choices(FORMATIONS[p.formation], FIVE[i]).includes(r));

    const asking = () => team.popups.some((id) => { try { return !!inst(id); } catch (e) { return false; } });   // throws if there is none

    let used = new Set();
    book.newGame = () => { used = new Set(); };
    const saved = (n) => { const p = window.__brb.myPlays()[n]; return book.valid(p) ? p : null; };
    const lineUpAs = (n) => {
      const p = saved(n), match = inst(controllerId);
      book.called = { ...p, slot: n + 1, f: FORMATIONS[p.formation], name: `my play ${n + 1}`, side: p.flip ? -1 : 1 };
      try { window[team.setUp](match, match, true); } finally { book.called = null; }   // true: as an audible, but it costs none
    };
    // Runs a few times a second: notices the snap, and says which plays can be called right now.
    book.calls = () => {
      if (!on('myPlays')) return [];
      try {
        const match = inst(controllerId), state = (inst(window.global[N.master_ball]) || NO_BALL)[N.state], mine = book.play && book.play.slot;
        if (mine && state > 1 && !practice.active) used.add(mine);
        if (state !== PLAY_ON || Number(match[N.state]) !== PLAYING || match[N.kicking] || match[N.down] >= 99 || asking()) return [];
        const ratings = book.ratings();
        return UNLOCKS.map((_, n) => ({ n, on: mine === n + 1, used: used.has(n + 1), locked: !book.unlocked(n, ratings) })).filter((c) => saved(c.n));
      } catch (e) { return []; }
    };
    book.snapped = () => { try { return Number((inst(window.global[N.master_ball]) || NO_BALL)[N.state]) !== PLAY_ON; } catch (e) { return true; } };
    book.call = (n) => {
      const c = book.calls().find((x) => x.n === n);
      if (c && !c.on && !c.used && !c.locked) lineUpAs(n);
    };
    // In practice, resetting runs your play again.
    const reset = practice.reset;
    if (reset) practice.reset = () => {
      const p = book.play;
      if (p && p.slot && saved(p.slot - 1)) book.called = p;
      try { reset(); } finally { book.called = null; }
    };
  }


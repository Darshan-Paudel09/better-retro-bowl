  // Practice: a normal match that is never saved. The clock is held, and each of your plays is set
  // up at the chosen yard line, down and distance (or plays on from there, if dynamic).
  const TOUCHDOWN = 1, KICK_GOOD = 6, KICK_BAD = 7;   // the game's numbers for how a possession ended
  const FIELD_GOAL = 1;                               // the kind of kick to set up (2 is an extra point)
  const KEPT = ['down', 'scrimmage', 'yards'];        // what a reset puts back
  function installPractice(N, inst, controllerId) {
    const practice = window.__brb && window.__brb.practice;
    if (!practice) return;
    const key = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && source(fn).includes('"s_set_up_play: difficulty');
    });
    if (!key) { console.warn('[brb] play setup not found: practice is unavailable'); return; }
    const hold = (match) => {
      match[N.quarter] = 1;
      match[N.minutes] = 2;
      match[N.seconds] = 0;
      match[N.audibles] = 5;                       // unlimited new plays
    };
    // Every player asks for a skin colour; the scout team's is white.
    const skinKey = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 3 && /\(238, 195, 154\)/.test(source(fn));
    });
    if (skinKey) {
      const skin = window[skinKey];
      window[skinKey] = function (player) {
        if (!practice.active || !player || player[N.offense] !== false) return skin.apply(this, arguments);
        if (N.cleats) player[N.cleats] = [1, 1, 1];     // each player has his own shoes, black by default
        return 0xffffff;
      };
    }
    // Nothing in practice counts, so don't announce achievements or records either.
    for (const k of Object.keys(window)) {
      const award = read(window, k);
      if (typeof award !== 'function' || !/"ui_(Achievement|NewRecord)"/.test(source(award))) continue;
      window[k] = function () { return practice.active ? undefined : award.apply(this, arguments); };
    }
    whiteMasks(N, practice);
    const thinOut = playerRemover(N, practice);
    let before = null;                              // the match as the current play began, for a reset
    // Run the same play again, whatever is happening. Settings changed since then apply too.
    practice.reset = () => {
      const match = inst(controllerId);
      if (!practice.playing || !before) return;
      for (const name of KEPT) match[N[name]] = before[name];
      const alarms = match[N.alarm];                // the timers that would have moved on from this play
      if (Array.isArray(alarms)) alarms.fill(-1);
      if (Number(match[N.state]) === REPLAYING) match[N.state] = PLAYING;
      window[key](match, match, true);
    };
    const kickKey = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 3 && source(fn).includes('"s_set_up_fieldgoal"');
    });
    if (!kickKey) console.warn('[brb] field goal setup not found: no kicking practice');
    const original = window[key];
    window[key] = function (match) {
      if (practice.active) {
        practice.playing = true;
        try {
          hold(match);
          if (N.possession && N.human_team) match[N.possession] = match[N.human_team];
          const drive = practice.mode === 'dynamic';
          // Static: every play from the chosen spot. Dynamic: only the first play of a drive.
          if (!drive || practice.fresh) {
            match[N.down] = drive ? practice.down : 1;
            match[N.scrimmage] = practice.spot - 50; // the game counts yards from midfield
            match[N.yards] = Math.min(drive ? practice.togo : 10, 100 - practice.spot);
          }
          practice.fresh = false;
        } catch (e) { console.warn('[brb] could not set up the practice play', e); }
        before = { spot: practice.spot };
        for (const name of KEPT) before[name] = match[N[name]];
        practice.snapAt = 0;
        if (practice.mode === 'kicking' && kickKey) return window[kickKey](match, match, FIELD_GOAL);
        const result = original.call(this, match, arguments[1], true);   // true: don't ask to punt or kick on 4th down
        thinOut();
        return result;
      }
      return original.apply(this, arguments);
    };
    // Touchdowns, turnovers, failed 4th downs and safeties all end in one function, which adds the
    // points, asks about the conversion and hands over the ball. In practice your touchdowns count six
    // and field goals three, with no conversion, nothing else scores, and there is just another play.
    const overKey = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 3 && source(fn).includes('"matchmsg_PATor2"');
    });
    if (overKey) {
      const over = window[overKey];
      window[overKey] = function (self, other, reason) {
        if (!practice.playing) return over.apply(this, arguments);
        const match = inst(controllerId), mine = Number(match[N.human_team]);
        if (reason === TOUCHDOWN && Number(match[N.possession]) === mine) match[N.team_score][mine] += 6;
        if (practice.mode === 'kicking' && practice.stats && (reason === KICK_GOOD || reason === KICK_BAD)) {
          const s = practice.stats, from = 114 - before.spot;
          s.kicks += 1;
          if (reason === KICK_GOOD) { s.kicked += 1; s.kickLongest = Math.max(s.kickLongest, from); match[N.team_score][mine] += 3; }
        }
        practice.fresh = true;
        return window[key](match, other, true);
      };
    } else console.warn('[brb] end of possession not found: practice will keep score');
    const mapKey = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 2 && source(fn).includes('is not a valid map reference');
    });
    // The record holding your career, teams and uniforms. Its number differs between builds, so
    // read it from the game's own code.
    let careerId = null;
    const career = new RegExp(`\\(\\s*\\w+,\\s*\\w+,\\s*(\\d+)\\s*\\)\\.${N.col_shirt_home}\\b`);
    for (const k of Object.keys(window)) {
      const fn = read(window, k), found = typeof fn === 'function' && career.exec(source(fn));
      if (found) { careerId = Number(found[1]); break; }
    }
    if (careerId === null) console.warn('[brb] uniforms not found: the scout team keeps its own look');
    if (!mapKey) console.warn('[brb] team names not found: the scout team keeps its own name');
    // Practice stats: the game adds each play to its players' records, so count what it adds. A catch and a pick are booked by
    // another function than the rest. Both are looked for now: later the mod's own hooks hide the code that calls them.
    const setters = new Set();
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      for (const m of source(fn).matchAll(/(\w+)\([^;"{}]*"stat_(?:complete|int)"\s*,/g)) {
        const set = read(window, m[1]);
        if (typeof set === 'function' && set.length === 3) setters.add(m[1]);
      }
    }
    function countStats(lookUp) {
      if (!setters.size) { console.warn('[brb] stat records not found: practice has no stats'); return; }
      const stats = practice.stats = { attempts: 0, complete: 0, yards: 0, touchdowns: 0, longest: 0, int: 0, sacked: 0, rush_attempts: 0, rush_yards: 0, rush_touchdowns: 0,
        kicks: 0, kicked: 0, kickLongest: 0 };
      const sacked = () => {
        const ball = (inst(window.global[N.master_ball]) || NO_BALL);
        return ball[N.state] !== BALL_WITH_QB && ball[N.state] !== BALL_IN_AIR && ball[N.holder] > 0 && inst(ball[N.holder])[N.position] === POS_QB;
      };
      let counting = false;                            // one setter may use another
      for (const k of setters) {
        const set = window[k];
        window[k] = function (record, name, value) {
          if (counting || !practice.playing || typeof name !== 'string' || !name.startsWith('stat_')) return set.apply(this, arguments);
          counting = true;
          try {
            const stat = name.slice(5), added = value - (lookUp(record, name) || 0);
            // Receivers have yards and touchdowns of their own: passing is the quarterback's record only.
            const passing = !stat.startsWith('rush_');
            // The game books a sack as a pass attempt that lost yards. Count it as a sack instead.
            if (passing && (stat === 'attempts' || stat === 'yards') && sacked()) {
              if (stat === 'attempts' && Number(lookUp(record, 'position')) === POS_QB) stats.sacked += 1;
            } else if (stat in stats && stat !== 'longest' && (!passing || Number(lookUp(record, 'position')) === POS_QB)) {
              stats[stat] += added;
              if (stat === 'yards') stats.longest = Math.max(stats.longest, added);
            }
          } catch (e) { /* not a player's record */ }
          // The game tires a player with every attempt. Practice is unlimited, so nobody tires.
          if (name.endsWith('attempts')) value = 0;
          try { return set.call(this, record, name, value); } finally { counting = false; }
        };
      }
    }
    // Called by the menu as practice starts. The lookup is one of the game's busiest functions, so it
    // is left alone outside practice.
    practice.begin = () => {
      if (!mapKey || careerId === null) return;
      const lookUp = window[mapKey];
      countStats(lookUp);
      let mine = null;
      window[mapKey] = function (map, key) {
        const found = lookUp(map, key);
        if (key !== 'tla') return found;
        // The match keeps its own copies of the teams, so tell yours apart by its name.
        if (!mine) try { mine = lookUp(inst(careerId)[N.myteam], 'tla'); } catch (e) { /* not on this screen */ }
        return mine && found !== mine ? 'PRC' : found;
      };
    };
    // Straight to a match, the way the game starts its own training: pick any other team, then change screens. Going through
    // the game's screens instead can get stuck on a story event, a bye week, the off-season or an advert.
    let pickTeam = null, goTo = null, matchRoom = 0, nextGame = null;
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn === 'function' && fn.length === 2 && source(fn).length < 1200 && source(fn).includes('"unplayed"') && !source(fn).includes('"week"')) nextGame = k;
      const m = !pickTeam && typeof fn === 'function' && fn.length === 2 && /^function[^{]*\{[\s{;]*[^;]*\.\w+ = 1;[\s;]*(\w+)\(\w+, ?\w+\);[\s;]*(\w+)\((\d+)\);[\s};]*$/.exec(source(fn));
      if (m) { [, pickTeam, goTo] = m; matchRoom = Number(m[3]); }
    }
    const preMatch = listed('rm_match', 20) === matchRoom ? listed('rm_pre_match', 20) : -1;
    if (!pickTeam) console.warn('[brb] match start not found: practice loads the slow way');
    // Whether a career is loaded: without one there is no team to practice with.
    practice.hasCareer = () => {
      if (!mapKey || careerId === null) return true;                     // can't tell, so let it try
      try { return !!window[mapKey](inst(careerId)[N.myteam], 'tla'); } catch (e) { return false; }
    };
    practice.jump = () => {
      if (!pickTeam || careerId === null) return false;
      const game = inst(careerId);
      // The pre-game screen also gives both teams their full kits. It needs a game still to play, which the off-season has not.
      const left = nextGame && preMatch >= 0 ? window[nextGame](game, game) : -1;
      if (left !== undefined && left !== null && Number(left) >= 0) { window[goTo](preMatch); return true; }
      window[pickTeam](game, game);
      window[goTo](matchRoom);
      return true;
    };
    practice.play = () => window[goTo](matchRoom);     // from the pre-game screen
    // Called once, before the kickoff: the other team kicks, so practice never opens with their drive.
    practice.receive = () => {
      const match = inst(controllerId);
      if (N.kickoffteam && N.possession && N.human_team) match[N.kickoffteam] = match[N.possession] = match[N.human_team] ? 0 : 1;
    };
    let checks = 0;
    setInterval(() => {
      if (!practice.active || (practice.playing && ++checks % 5)) return;   // once it is under way, twice a second will do
      try { const match = inst(controllerId); if (match) hold(match); } catch (e) { /* between plays */ }
      try {
        const game = inst(careerId);                 // throws on screens that don't have it
        scoutKit(N, game);
      } catch (e) { /* not on this screen */ }
    }, 100);
    // Follow each pass from the QB's hand to where it is caught or lands.
    let from = null;
    (function follow() {
      requestAnimationFrame(follow);
      if (!practice.playing) return;
      try {
        const ball = (inst(window.global[N.master_ball]) || NO_BALL);
        if (ball[N.state] === BALL_WITH_QB) practice.thrown = null;   // it stays up until the next snap
        if (ball[N.state] !== BALL_IN_AIR) { from = null; return; }
        if (from === null) from = ball.x;
        const yards = Math.round(Math.abs(ball.x - from) / 20);
        if (yards !== practice.thrown) { practice.thrown = yards; if (practice.show) practice.show(); }
      } catch (e) { from = null; }
    })();
    practice.ready = true;
  }

  // No defense and 7 on 7: the game lines up all 22 players, then some are taken off the field. In
  // 7 on 7 the center stays to snap and block, against at most two blitzing linebackers.

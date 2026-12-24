  // Changed your mind? A button to go from the extra point to 2 points and back, and from a field goal to a play and back, on
  // 4th down or late in a half. The game only has it on 4th down and takes a timeout for it. Here it is free, there and back
  // once a down: each switch deals a new play, so more would let you shop for one.
  // BIG LEG: field goals from LONGER yards farther back than the game allows. Its 4th down question then offers the field goal
  // instead of a punt, and the button on the play screen punts.
  const LONGER = 15, FG_FROM = -2;                    // the game asks about a field goal from this spot on, in yards from midfield
  const EXTRA_POINT = 6, FIELD_GOAL_TRY = 1, EXTRA_POINT_TRY = 2, SWITCHES = 2;   // the game's down, and its two kinds of kick

  function installSwitchKick(N, hooks, badges) {
    const { setUpKick, setUpPlay, goForIt, kickIt, extraPoint, goButton, kickButton } = hooks;
    if (![setUpKick, setUpPlay, goForIt, kickIt, extraPoint, goButton, kickButton, hooks.create].every(Boolean) || !['timeouts', 'txt'].every((name) => typeof N[name] === 'string')) {
      console.warn('[brb] no switching between a kick and a play');
      return;
    }
    const practice = window.__brb.practice;
    let used = 0, switching = false, offered = false, from = null;      // offered: his question had the long field goal in it. from: the real spot while the game is told another
    const allowed = () => !practice.active && !hooks.game()[N.gamepractice] && used < SWITCHES;
    function show(match, { width, edge, size, sprite, y, object }, words) {
      const x = Number(match[N.drivedir]) === -1 ? edge : window[width]() - edge - window[size](sprite);
      window[hooks.create](x, y, 'Text', object);
      hooks.inst(object)[N.txt] = words;
    }
    const yours = (match) => Number(match[N.possession]) === Number(match[N.human_team]);
    // Too far for the game, but not for him.
    const far = (match) => match[N.scrimmage] <= 0 && match[N.scrimmage] >= FG_FROM - LONGER && !practice.active && !hooks.game()[N.gamepractice] && yours(match) && badges.farLeg();
    const lastBall = () => window.global[N.master_ball];
    const setUp = (key, after) => {
      const original = window[key];
      window[key] = function () {
        if (!switching) used = 0;
        offered = false;
        if (from !== null) { arguments[0][N.scrimmage] = from; from = null; }
        const before = lastBall();
        const result = original.apply(this, arguments);
        // At the end of a drive or a half the game stops here without lining anyone up. A real one has a new ball.
        hooks.safe(() => { const match = hooks.match(); if (lastBall() !== before && yours(match)) after(match); });
        return result;
      };
    };
    // The 4th down question: a field goal where it would offer to punt.
    const words = hooks.words && window[hooks.words], puntIt = (/\b(\w+)\(\s*\w+,\s*\w+,\s*5\s*\)/.exec(source(window[(/else\s*\{?\s*(\w+)\(/.exec(source(window[kickIt])) || [])[1]])) || [])[1];
    if (words && puntIt && hooks.swap) {
      window[hooks.words] = function (self, other, key) {
        if (key === 'matchmsg_PlayPunt' && hooks.safe(() => far(hooks.match()), false)) {
          offered = true;
          return window[hooks.swap](words.call(this, self, other, 'matchmsg_PlayFG'), '$down', words.call(this, self, other, 'down_4'));
        }
        return words.call(this, self, other, offered && key === 'Punt' ? 'Field Goal' : key);
      };
      const punt = window[puntIt];
      window[puntIt] = function (match, other, what) {
        if (what === 5 && offered) { offered = false; return window[setUpKick](match, other, FIELD_GOAL_TRY); }
        return punt.apply(this, arguments);
      };
    } else console.warn('[brb] 4th down question not found: BIG LEG only has its button');
    // Before 4th down a kick only makes sense when time runs out: the last minute of a half, or overtime.
    const hurry = (match) => { const q = Number(match[N.quarter]); return q > 4 || (q % 2 === 0 && Number(match[N.minutes]) < 1); };
    // The game makes its own button on 4th down with a timeout left.
    const hasOwn = (match) => Number(match[N.down]) === 4 && match[N.timeouts] > 0;
    setUp(setUpKick, (match) => {
      const kick = Number(match[N.kicking]);
      if (hasOwn(match) && kick === FIELD_GOAL_TRY) return;
      if (allowed() && (kick === FIELD_GOAL_TRY || kick === EXTRA_POINT_TRY)) show(match, goButton, kick === EXTRA_POINT_TRY ? 'Go For 2' : 'Go For It');
    });
    setUp(setUpPlay, (match) => {
      const down = Number(match[N.down]), long = far(match) && !offered, range = match[N.scrimmage] > 0 || long;          // past midfield
      if (match[N.kicking]) return;
      if (hasOwn(match)) { if (long) hooks.inst(kickButton.object)[N.txt] = 'Field Goal'; return; }
      if (!allowed()) return;
      if (down === EXTRA_POINT || down === 4 || (down >= 1 && down < 4 && range && hurry(match))) show(match, kickButton, down === EXTRA_POINT ? 'Kick For 1' : range ? 'Field Goal' : 'Punt');
    });
    const click = (key, instead) => {
      const original = window[key];
      window[key] = function (self) {
        const match = hooks.match();
        if (!yours(match)) return undefined;
        const left = match[N.timeouts], free = used < SWITCHES, spot = match[N.scrimmage];
        const long = key === kickIt && Number(match[N.down]) !== EXTRA_POINT && !offered && hooks.safe(() => far(match), false);
        used += 1;
        switching = true;
        offered = false;
        if (long) { from = spot; match[N.scrimmage] = 1; }                             // it would punt from here
        try { return instead && instead(match, self) ? undefined : original.apply(this, arguments); } finally {
          switching = false;
          if (from !== null) { match[N.scrimmage] = from; from = null; }
          if (free) match[N.timeouts] = left;
        }
      };
    };
    click(goForIt);
    click(kickIt, (match, self) => {
      if (Number(match[N.down]) !== EXTRA_POINT) return false;
      window[extraPoint](match, self);
      return true;
    });
  }


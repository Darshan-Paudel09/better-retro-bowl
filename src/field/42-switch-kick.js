  // Changed your mind? A button to go from the extra point to 2 points and back, and from a field goal to a play and back, on
  // 4th down or late in a half. The game only has it on 4th down and takes a timeout for it. Here it is free, there and back
  // once a down: each switch deals a new play, so more would let you shop for one.
  const EXTRA_POINT = 6, FIELD_GOAL_TRY = 1, EXTRA_POINT_TRY = 2, SWITCHES = 2;   // the game's down, and its two kinds of kick

  function installSwitchKick(N, hooks) {
    const { setUpKick, setUpPlay, goForIt, kickIt, extraPoint, goButton, kickButton } = hooks;
    if (![setUpKick, setUpPlay, goForIt, kickIt, extraPoint, goButton, kickButton, hooks.create].every(Boolean) || !['timeouts', 'txt'].every((name) => typeof N[name] === 'string')) {
      console.warn('[brb] no switching between a kick and a play');
      return;
    }
    const practice = window.__brb.practice;
    let used = 0, switching = false;
    const allowed = () => !practice.active && !hooks.game()[N.gamepractice] && used < SWITCHES;
    function show(match, { width, edge, size, sprite, y, object }, words) {
      const x = Number(match[N.drivedir]) === -1 ? edge : window[width]() - edge - window[size](sprite);
      window[hooks.create](x, y, 'Text', object);
      hooks.inst(object)[N.txt] = words;
    }
    const yours = (match) => Number(match[N.possession]) === Number(match[N.human_team]);
    const lastBall = () => window.global[N.master_ball];
    const setUp = (key, after) => {
      const original = window[key];
      window[key] = function () {
        if (!switching) used = 0;
        const before = lastBall();
        const result = original.apply(this, arguments);
        // At the end of a drive or a half the game stops here without lining anyone up. A real one has a new ball.
        hooks.safe(() => { const match = hooks.match(); if (lastBall() !== before && yours(match)) after(match); });
        return result;
      };
    };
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
      const down = Number(match[N.down]), range = match[N.scrimmage] > 0;          // past midfield
      if (match[N.kicking] || hasOwn(match) || !allowed()) return;
      if (down === EXTRA_POINT || down === 4 || (down >= 1 && down < 4 && range && hurry(match))) show(match, kickButton, down === EXTRA_POINT ? 'Kick For 1' : range ? 'Field Goal' : 'Punt');
    });
    const click = (key, instead) => {
      const original = window[key];
      window[key] = function (self) {
        const match = hooks.match();
        if (!yours(match)) return undefined;
        const left = match[N.timeouts], free = used < SWITCHES;
        used += 1;
        switching = true;
        try { return instead && instead(match, self) ? undefined : original.apply(this, arguments); } finally {
          switching = false;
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


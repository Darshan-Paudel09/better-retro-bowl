  // NFL OT: the NFL's overtime (2025 on). A coin toss, then both teams get the ball, even after a touchdown. After that the
  // next lead wins. A defensive score or a safety on the first drive ends it too.
  // The game already keeps who has had the ball, but only asks in the playoffs: here it always counts.
  // One difference: if a quarter's worth of overtime runs out before the second team has the ball, they still get their drive.
  const OVERTIME = 5, KICK_STEP = 1, NEW_QUARTER = 13, OVERTIME_WON = 17;    // the game's quarter and steps

  function installOvertime(N, hooks) {
    const lost = ['quarter', 'team_score', 'had_ot_possession', 'last_week_regular'].filter((name) => typeof N[name] !== 'string');
    // The question itself: a small function that reads the week and who has had the ball.
    const both = Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === 2 && ['had_ot_possession', 'last_week_regular'].every((name) => source(fn).includes(`.${N[name]}`)) && source(fn).includes('return false');
    });
    const drive = hooks.drive && window[hooks.drive];
    if (!both || !drive || lost.length) { console.warn('[brb] NFL OT not available:', lost.join(', ') || 'no drives'); return; }
    const practice = (window.__brb && window.__brb.practice) || {};
    const wanted = () => on('nflOt') && !practice.active;
    const has = (match) => Number(match[N.possession]);
    // The team with the ball counts: a pick six is that team's turn.
    const had = (match, team) => has(match) === team || Number(match[N.had_ot_possession][team]) === 1;
    const bothHad = (match) => had(match, 0) && had(match, 1);
    const lead = (match) => Number(match[N.team_score][0]) - Number(match[N.team_score][1]);

    const original = window[both];
    window[both] = function (match) {
      return wanted() ? hooks.safe(() => bothHad(match), true) : original.apply(this, arguments);
    };

    let waiting = false, kicker = null;
    window[hooks.drive] = function (match, other) {
      const run = () => drive.apply(this, arguments);
      if (!wanted() || Number(match[N.quarter]) < OVERTIME) return run();
      if (waiting) return undefined;
      const step = Number(match[N.comm_stage]), first = Number(match[N.quarter]) === OVERTIME;
      if (step === NEW_QUARTER && first && lead(match) === 0 && kicker === null && window.__brb.coinToss) {
        waiting = true;
        window.__brb.coinToss((youKick) => {
          const me = Number(match[N.human_team]);
          waiting = false;
          kicker = youKick ? me : 1 - me;
          try { window[hooks.drive](match, other); } finally { kicker = null; }
        });
        return undefined;
      }
      if (step === KICK_STEP) {                                  // a kickoff is next, and this team kicks
        if (kicker !== null) { match[N.possession] = kicker; kicker = null; }
        const ahead = lead(match) === 0 ? null : lead(match) > 0 ? 0 : 1;
        if (ahead !== null && (ahead !== has(match) || bothHad(match))) match[N.comm_stage] = OVERTIME_WON;
      }
      if (step === NEW_QUARTER && !first && !bothHad(match)) {   // time ran out on the first drive: play on, as the playoffs do
        const game = hooks.game(), weeks = game[N.last_week_regular];
        game[N.last_week_regular] = -1;
        try { return run(); } finally { game[N.last_week_regular] = weeks; }
      }
      return run();
    };
  }

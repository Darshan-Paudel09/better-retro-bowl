
  // CLUTCH: late in a close game the other team's drives lean toward an ending that leaves the result up to you. Their drives
  // are dice rolls, a few plays each. This rolls once more when a drive starts, and in 2 of 3 bends the plays that go against it:
  //   hold   behind or tied: they don't score out of reach, and don't run out the clock
  //   push   ahead by one score: they keep moving, as long as you would have time to answer
  // A drive that isn't picked goes the game's own way, so a stop or a dagger can still happen.
  // A picked drive also leaves you about TIME_TO_ANSWER if you were tied, or ahead and they push, and if there was that much when they got the ball.
  const CLUTCH_PLAYOFFS = 1, CLUTCH_SEASON = 2;                  // the setting: these, or 3 for both
  const LATE = 120;                                              // seconds left in the 4th quarter
  const PICKED = 2 / 3, PUSH_ODDS = 0.6;                         // how many drives, and how many of those push when you are ahead
  const ONE_SCORE = 8;
  const TIME_TO_ANSWER = { legend: 30, extreme: 35, other: 45 };  // seconds left for you, by difficulty,
  const LESS = 3, MORE = 8;                                       // and each drive leaves up to this much less or more
  const SPREAD = 0.6;                                             // how much of the time above that is left after a play, at least
  const KICK = 6, QUICK_STOP = 6;                                // the step before a field goal, and seconds a stop takes
  const NO_DEFENDER = -4, FIELD_END = 50;

  function installClutch(N, hooks, legend) {
    const names = ['quarter', 'minutes', 'seconds', 'time_subtract', 'team_score', 'drives', 'week', 'last_week_regular', 'comm_defender', 'had_ot_possession', 'scrimmage'];
    const lost = names.filter((name) => typeof N[name] !== 'string');
    const original = hooks.drive && window[hooks.drive];
    if (!original || lost.length) { console.warn('[brb] CLUTCH not available:', lost.join(', ') || 'no drives'); return; }

    let plan = null;                                             // for one drive of theirs: { match, drive, hold, push, time, start }
    const theirs = (match) => Number(match[N.possession]) !== Number(match[N.human_team]);
    const lead = (match) => { const me = Number(match[N.human_team]), s = match[N.team_score]; return Number(s[me]) - Number(s[1 - me]); };
    const left = (match) => Number(match[N.minutes]) * 60 + Number(match[N.seconds]) - Number(match[N.time_subtract] || 0);
    const usual = () => TIME_TO_ANSWER[legend.active() ? 'legend' : Number(hooks.game()[N.op_difficulty]) === EXTREME ? 'extreme' : 'other'];
    function wanted() {
      const setting = window.__brb && window.__brb.clutch ? window.__brb.clutch() : 0, game = hooks.game();
      const practice = window.__brb && window.__brb.practice;
      if (!setting || !game || (practice && practice.active)) return false;
      return (setting & (Number(game[N.week]) > Number(game[N.last_week_regular]) ? CLUTCH_PLAYOFFS : CLUTCH_SEASON)) > 0;
    }
    function planFor(match) {
      const quarter = Number(match[N.quarter]), ahead = lead(match);
      if (!theirs(match) || !wanted() || Math.abs(ahead) > ONE_SCORE) return null;
      const overtime = quarter >= 5;
      if (!overtime && (quarter !== 4 || left(match) > LATE)) return null;
      const drive = `${quarter}|${match[N.drives]}|${match[N.team_score].join()}`;
      if (!plan || plan.match !== match || plan.drive !== drive) {
        const hold = Math.random() < PICKED;
        plan = { match, drive, hold, push: hold && !overtime && ahead > 0 && Math.random() < PUSH_ODDS, time: Math.round(usual() - LESS + Math.random() * (LESS + MORE)), start: left(match) };
      }
      return plan;
    }
    // Would you still have a real chance if they scored this many now?
    function answerable(match, points) {
      const after = lead(match) - points;
      if (after >= 0) return true;
      // The game's own overtime: a touchdown wins a season game at once.
      if (Number(match[N.quarter]) >= 5 && points > 3 && !on('nflOt') && Number(hooks.game()[N.week]) <= Number(hooks.game()[N.last_week_regular])) return false;
      if (Number(match[N.quarter]) >= 5) return !match[N.had_ot_possession] || !Number(match[N.had_ot_possession][Number(match[N.human_team])]);
      return after >= -ONE_SCORE && left(match) >= plan.time;
    }
    const giveUp = (match) => { match[N.comm_defender] = NO_DEFENDER; match[N.comm_stage] = LOST_IT; };     // a fumble, a sack or a pick
    function bend(match, now, spot, clock) {
      const end = Number(match[N.comm_stage]), reached = spot + Number(match[N.comm_gain]);
      const gained = [NEW_SPOT, SCORED, ...BEAT_A_DEFENDER].includes(end), touchdown = end === SCORED || (gained && reached >= FIELD_END);
      if (gained && now.hold) {
        const bleeding = Number(match[N.quarter]) === 4 && lead(match) < 0 && left(match) < plan.time;       // you'd never see the ball again
        if (touchdown ? answerable(match, 7) : !bleeding) return;
        match[N.scrimmage] = spot;
        match[N.time_subtract] = Math.min(Number(match[N.time_subtract] || 0), clock + QUICK_STOP);
        // Close enough to kick: only a turnover keeps them from a field goal you couldn't answer.
        if (spot > 0 && !answerable(match, 3)) giveUp(match);
        else { match[N.comm_defender] = NO_DEFENDER; match[N.comm_stage] = STOPPED; }
      } else if (now.push && (end === STOPPED || end === LOST_IT)) {
        const score = reached >= FIELD_END;
        if (!answerable(match, 7)) return;                       // no time left for you: they have to earn it
        match[N.comm_defender] = NO_DEFENDER;
        if (!score) match[N.scrimmage] = reached;
        match[N.comm_stage] = score ? SCORED : NEW_SPOT;
      }
    }
    // While you are tied, or ahead and they push, their plays can't take the clock below what you need to answer a score. Neither can a score
    // that leaves you behind by one. (The clock runs down between their plays, so it has to be kept up as they go.) Each play
    // takes part of what is above that. Did they start with less? Then the clock is the game's: it must not stand still for them.
    function leaveTime(match, clock) {
      const now = planFor(match);
      if (Number(match[N.quarter]) !== 4 || !now || !now.hold || now.start < now.time || (lead(match) > 0 && !now.push)) return;
      const step = Number(match[N.comm_stage]), keep = now.time + Math.max(0, clock - now.time) * SPREAD, short = Math.min(keep, clock) - left(match), after = lead(match) - (step === SCORED ? 7 : step === KICK ? 3 : 0);
      if (short > 0 && (lead(match) >= 0 || (step === SCORED && after >= -ONE_SCORE))) match[N.time_subtract] = Math.max(0, Number(match[N.time_subtract] || 0) - short);
    }
    window[hooks.drive] = function (match) {
      const clock = left(match);
      const before = hooks.safe(() => {
        const now = planFor(match), step = Number(match[N.comm_stage]);
        if (now && now.hold && step === KICK && !answerable(match, 3)) giveUp(match);
        return now && step === SERIES ? { now, spot: Number(match[N.scrimmage]), clock: Number(match[N.time_subtract] || 0) } : null;
      }, null);
      const result = original.apply(this, arguments);
      hooks.safe(() => { if (theirs(match)) leaveTime(match, clock); });          // first, or the play looks like it took all their time
      if (before) hooks.safe(() => { if (theirs(match)) bend(match, before.now, before.spot, before.clock); });
      hooks.safe(() => { if (theirs(match)) leaveTime(match, clock); });
      return result;
    };
    if (window.__brb) window.__brb.clutchPlan = () => plan;
  }

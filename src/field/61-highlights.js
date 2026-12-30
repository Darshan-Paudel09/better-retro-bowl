  // What the menu needs to keep a replay as a highlight: what happened, in which game, and a way back to its first frame.
  const GOALS = [300, 2300];                          // px: where the goal lines are
  const BALL_SAYS = { 7: 'INCOMPLETE', 11: 'SACK' };
  function installHighlights(N, inst, controllerId, replay) {
    const mod = window.__brb, world = window.global;
    // A playoff week in the game's own words, 'NFC WILD CARD 1', without the conference and the number. '' in the season.
    const weekName = Object.keys(window).find((k) => { const fn = read(window, k); return typeof fn === 'function' && fn.length === 3 && source(fn).includes('"ui_Week"') && source(fn).includes('"ui_SuperBowl"'); });
    const roundOf = (game) => {
      if (Number(game[N.week]) <= Number(game[N.last_week_regular])) return '';
      const name = weekName ? String(window[weekName](game, game, 0)).toUpperCase().replace(/^[AN]FC /, '').replace(/ \d$/, '').replace(/^CHAMPION$/, 'CHAMPIONSHIP') : '';
      return name || 'PLAYOFFS';
    };
    const outcome = (match, ball, reason) => {
      const ownDown = Number(match[N.down]) < 6, direction = Number(match[N.drivedir]);
      const yards = (to) => Math.round((to - match[N.x_scrim]) * direction / 20);
      if (reason === 1) return Number(match[N.down]) === 99 || Number(match[N.kicking]) === 3 ? ['RETURN TD', 6] : ownDown ? [`${yards(GOALS[direction > 0 ? 1 : 0])} YD TOUCHDOWN`, 6] : ['2 POINTS', 2];
      if (reason === 6) return Number(match[N.kicking]) === 1 ? ['FIELD GOAL', 3] : ['EXTRA POINT', 1];
      if (reason === 7) return ['MISSED KICK', 0];
      if (reason === 3 || reason === 4) return ['TURNOVER', 0];
      if (BALL_SAYS[ball[N.state]]) return [BALL_SAYS[ball[N.state]], 0];
      if (reason !== 0 || !ownDown) return ['BIG PLAY', 0];
      const gained = yards(ball[N.xdead]);
      return [gained >= 0 ? `${gained} YD GAIN` : `${-gained} YD LOSS`, 0];
    };
    // The score before and after it, [you, them]: the game adds the points after the replay. null in practice, where it means nothing.
    const scoring = (reason) => {
      if (mod.practice.active) return null;
      const match = inst(controllerId), us = Number(match[N.human_team]), side = Number(match[N.possession]), [label, points] = outcome(match, inst(world[N.master_ball]), reason);
      const before = [us, 1 - us].map((one) => Number(match[N.team_score][one])), after = [before[0] + (us === side ? points : 0), before[1] + (us === side ? 0 : points)];
      return { label, points, side, before, after, quarter: Number(match[N.quarter]) };
    };
    mod.replayAbout = () => {
      const match = inst(controllerId), us = Number(match[N.human_team]), game = mod.gameNow(), told = scoring(replay.reason());
      const about = { career: mod.careerNow(), year: Number(game[N.year]), week: Number(game[N.week]), ...replay.story.about() };
      if (!told) return { ...about, practice: true, label: outcome(match, inst(world[N.master_ball]), replay.reason())[0], score: '' };
      const { label, points, before, after, quarter } = told, left = Math.max(0, Number(match[N.minutes]) * 60 + Number(match[N.seconds]));
      const time = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
      return {
        ...about, round: roundOf(game), them: String(replay.lookUp(match[N.team][1 - us], 'tla')), label,
        before: before.join('-'), score: after.join('-'), points, quarter, left: time, clock: `${quarter > 4 ? 'OT' : `Q${quarter}`} ${time}`,
      };
    };
    mod.endReplay = replay.finish;
    mod.replayAt = () => Number(world[N.replay_frame]);
    mod.seekReplay = (frame) => { world[N.replay_frame] = frame; };
    mod.replayLength = replay.length;
    mod.replayShare = () => world[N.replay_frame] / replay.length();
    return scoring;
  }

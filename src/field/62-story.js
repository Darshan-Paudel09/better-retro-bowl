  // The story of a play: who made it, what it did to the game, and the scoreboard while it plays again.
  // The game leaves its scoreboard out of replays, so a highlight had no score, clock or names. Every recorded moment keeps
  // the clock and who has the ball, and during a replay the game's own scoreboard is drawn from that.
  const PAST_GOAL = [300, 2300], POSTS = [100, 2500];           // px: where a touchdown and a kick count
  const LATE_SCORE = 12;               // moments before the end the score changes, if the ball was never seen crossing
  const CLUTCH_QUARTER = 4, KICKER = 10;
  const BOARD = 14, BUTTONS = 140;     // px the replay's R moves down, and over from the left
  const TOP = 40;                      // px: the game's own words below this are the level's name, which a replay does show

  // What these points did to the game late in it. before and after: [you, them].
  function bigPlay(quarter, before, after) {
    const was = before[0] - before[1], is = after[0] - after[1];
    if (quarter < CLUTCH_QUARTER || after[0] === before[0]) return '';
    return was < 0 && is === 0 ? 'tying' : was <= 0 && is > 0 ? 'ahead' : '';
  }

  // Follows the score through a game, to tell a game winner once it is over. mark(plays, what) is told about earlier plays.
  function followLead(mark) {
    let leader = null, touchdown = null, last = null;
    // The point after is often what ties or wins it, but the touchdown is the play to remember.
    const settle = (lead) => {
      const td = touchdown;
      touchdown = null;
      if (!td || ![1, 2].includes(lead - td.lead)) return;
      const big = td.lead <= 0 && lead > 0 ? 'ahead' : td.lead < 0 && lead === 0 ? 'tying' : '';
      if (big && td.quarter >= CLUTCH_QUARTER) mark([td.play], big);
      if (big === 'ahead') leader = { plays: [td.play], quarter: td.quarter };
    };
    return {
      // points: what the play scored, for either team. Returns what it did to the game.
      play({ play, quarter, before, after }) {
        const was = before[0] - before[1], is = after[0] - after[1], points = after[0] - before[0];
        if (last && quarter < last.quarter) leader = touchdown = null;                         // another game
        const td = touchdown, conversion = td && (points === 1 || points === 2);
        settle(conversion ? is : was);
        if (was <= 0 && !conversion) leader = null;
        if (is <= 0) leader = null;
        else if (was <= 0) leader = { plays: conversion ? [td.play, play] : [play], quarter };
        if (points === 6) touchdown = { play, quarter, lead: is };
        last = { quarter, lead: is };
        return bigPlay(quarter, before, after);
      },
      over(lead) {
        const now = Number.isFinite(lead) ? lead : last ? last.lead : 0;
        settle(now);
        if (now > 0 && leader && leader.quarter >= CLUTCH_QUARTER) mark(leader.plays, 'winner');
        leader = touchdown = last = null;
      },
    };
  }

  // Which moment of the recording the score changes at. moments: [{ x, held }], way: 1 to the right, -1 to the left.
  function scoredAt(moments, way, points) {
    const kick = points === 1 || points === 3, line = (kick ? POSTS : PAST_GOAL)[way > 0 ? 1 : 0];
    const at = moments.findIndex((m) => (m.x - line) * way >= 0 && (kick || m.held));
    return at >= 0 ? at : Math.max(0, moments.length - LATE_SCORE);
  }

  // Who made the play: [passer, catcher], or [runner]. For every moment { id, mine, air }: who had the ball, null for nobody,
  // and whether it was in the air. A handoff also leaves his hands, but not through the air.
  function madeBy(moments) {
    const thrown = moments.findIndex((m, i) => m.air && moments.slice(0, i).some((one) => one.id !== null));
    const lastOf = (some) => some.filter((m) => m.id !== null).pop(), held = thrown < 0 ? [lastOf(moments)] : [lastOf(moments.slice(0, thrown)), lastOf(moments.slice(thrown))];
    return [...new Set(held.filter((m) => m && m.mine).map((m) => m.id))];
  }

  // moments: what note() returned at one moment of the recording, or at all of them with the ball's x.
  function installStory(N, inst, controllerId, hooks, team, moments) {
    const mod = window.__brb, world = window.global, marks = {};
    const match = () => inst(controllerId), ball = () => inst(world[N.master_ball]);
    const field = (map, key) => window[team.read](map, key);
    const readable = !!team.read && typeof N.pmap === 'string';
    if (!readable) console.warn('[brb] player names not found: highlights have none');
    const mark = (plays, what) => {
      for (const play of plays) marks[play] = what;
      if (mod.playMarked) mod.playMarked(plays, what);
    };
    const lead = followLead(mark);
    const held = (holder) => holder > 0 || (!!holder && typeof holder === 'object');      // the newest builds keep a reference here
    let kicker = null, play = 0, big = '', change = null, showing = false, shownAt = -1000;       // shownAt: when a replay last moved. Every page writes words, and asking for a match where there is none throws
    mod.playMark = (id) => marks[id] || '';

    const over = hooks.gameOver && window[hooks.gameOver];
    if (over) window[hooks.gameOver] = function () {
      hooks.safe(() => {
        const now = hooks.match(), us = now ? Number(now[N.human_team]) : 0;
        if (!mod.practice.active) lead.over(now ? Number(now[N.team_score][us]) - Number(now[N.team_score][1 - us]) : NaN);
      });
      return over.apply(this, arguments);
    };

    // The game's own scoreboard, drawn right after the one line of words a replay has.
    const board = Object.keys(window).find((k) => { const fn = read(window, k); return typeof fn === 'function' && fn.length === 2 && source(fn).includes('"quarter_"') && source(fn).includes('"tla"') && source(fn).includes(`.${N.pos_name}`); });
    const write = hooks.text && window[hooks.text];
    if (!board || !write || !N.timeouts) console.warn('[brb] scoreboard not found: replays have none');
    else window[hooks.text] = function (self, other, x, y) {
      const result = write.apply(this, arguments);
      if (!showing && y > TOP && performance.now() - shownAt < 250) hooks.safe(() => { if (self === match() && mod.replaying()) drawBoard(self); });
      return result;
    };
    // The big R of a replay sits where the scoreboard is: put it under there, and on the left also past the mod's buttons.
    const markKey = board && Object.keys(window).map((k) => { const fn = read(window, k), s = typeof fn === 'function' ? source(fn) : ''; return s.length < 9000 && (/(\w+)\(\w+,\s*\w+,[^"]{0,120}"R",\s*\(?-1\)?,/.exec(s) || [])[1]; }).find(Boolean);
    const drawMark = markKey && window[markKey];
    if (drawMark) window[markKey] = function (self, other, x, y, words, ...rest) {
      const moved = words === 'R' && performance.now() - shownAt < 250;
      return moved ? drawMark.call(this, self, other, x < 100 ? x + BUTTONS : x, y + BOARD, words, ...rest) : drawMark.apply(this, arguments);
    };
    function drawBoard(now) {
      const all = moments.at(world[N.replay_frame]), carrier = ball();
      if (!all) return;
      const [quarter, minutes, seconds, holder] = all, score = now[N.team_score], was = [score[0], score[1]];
      const kept = [N.quarter, N.minutes, N.seconds].map((key) => [key, now[key]]), had = carrier[N.holder];
      showing = true;
      try {
        now[N.quarter] = quarter;
        now[N.minutes] = minutes;
        now[N.seconds] = seconds;
        carrier[N.holder] = holder;
        if (change && world[N.replay_frame] >= change.at) score[change.team] = was[change.team] + change.points;
        window[board](now, now);
      } finally {
        for (const [key, value] of kept) now[key] = value;
        carrier[N.holder] = had;
        score[0] = was[0];
        score[1] = was[1];
        showing = false;
      }
    }

    const personOf = (p) => {
      const map = p[N.pmap], [first, last] = ['fname', 'lname'].map((key) => String(field(map, key)).toUpperCase());
      return { id: ['randnum', 'position', 'skin'].map((key) => field(map, key)).join('|'), first, last, name: `${first[0] || ''}.${last}` };
    };
    return {
      seen(p) { if (readable && p !== kicker && hooks.mine(p) && Number(field(p[N.pmap], 'position')) === KICKER) kicker = p; },
      shown() { shownAt = performance.now(); },
      note(self) {
        const now = match();
        return [now[N.quarter], now[N.minutes], now[N.seconds], held(self[N.holder]) ? self[N.holder] : NOBODY, Number(self[N.state]) === BALL_IN_AIR];
      },
      // A play is over: { quarter, before, after, points, side }, the side that gets the points. null in practice.
      over(told) {
        play = Date.now();
        big = told ? lead.play({ play, ...told }) : '';
        const seen = moments.all();
        change = told && told.points ? { team: told.side, points: told.points, at: scoredAt(seen.map(({ x, note }) => ({ x, held: !!note && note[3] !== NOBODY })), Number(match()[N.drivedir]), told.points) } : null;
      },
      // For the highlight: who did it, and what it meant.
      about() {
        const kick = Number(match()[N.kicking]), yours = (id) => { const p = inst(id); return !!p && !!hooks.mine(p); };
        const told = moments.all().map(({ note }) => (note && note[3] !== NOBODY ? { id: note[3], mine: yours(note[3]), air: note[4] } : { id: null, mine: false, air: !!note && note[4] }));
        const men = !readable ? [] : kick && kick !== KICKOFF ? [kicker] : madeBy(told).map((id) => inst(id));
        return { play, big: marks[play] || big, who: men.filter((p) => p && p[N.pmap] >= 0).map(personOf) };
      },
    };
  }

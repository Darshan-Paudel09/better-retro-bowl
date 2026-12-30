  // The phone game's instant replay is still in the web game: it records every player, plays it back, and can be
  // dragged or skipped. Three "is this a browser" checks turn it off, so answer no during just those calls.
  const BIG_GAIN = 20;           // yards a play has to beat for a dynamic replay
  const BALL_DOWN = [4, 8];      // ball states: tackled or out of bounds
  const BY_BUTTONS = [162, 32, 74];      // left of this and between these: around FAVORITE and NEXT. A tap that just misses them doesn't skip the replay
  const TAP_SLOP = 6;            // a press that moves less than this is a tap
  const PLAYING = 2, REPLAYING = 3;   // what the match is doing
  function installReplay(N, inst, controllerId, hooks, team) {
    const find = (n, ...parts) => Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === n && parts.every((part) => source(fn).includes(part));
    });
    const need = ['browser', 'my_replay', 'replay_frame', 'replay_do', 'replay_drag_x', 'state', 'master_ball', 'x_scrim', 'drivedir', 'xdead', 'down', 'kicking'];
    const start = find(3, '"s_start_replay"'), end = find(2, '"s_end_replay"');
    const show = N.my_replay && find(2, `.${N.my_replay}`, `.${N.replay_frame}`, `.${N.browser}`);
    const record = N.my_replay && find(2, `.${N.my_replay}`, `.${N.browser}`, '300');
    const options = find(2, 'is not a valid map reference'), list = find(2, '(ds_list_find_value)');
    const count = show && (new RegExp(`= (\\w+)\\(\\s*\\w+\\.${N.my_replay}\\s*\\)`).exec(source(window[show])) || [])[1];   // the length of a list
    const lost = need.find((name) => typeof N[name] !== 'string');
    if (lost || !start || !end || !show || !record || !options || !list || !count) { console.warn('[brb] replays not found', lost || ''); return; }
    const mode = () => (window.__brb && window.__brb.replays ? window.__brb.replays() : 0);
    const world = window.global;
    const as = (browser, key) => {
      const original = window[key];
      return function () {
        const was = world[N.browser];
        world[N.browser] = browser;
        try { return original.apply(this, arguments); } finally { world[N.browser] = was; }
      };
    };
    // Dynamic: the game flags touchdowns, turnovers, and long or off-the-post kicks itself. Its own mark for gains is
    // 15 yards on a run and 25 on a pass, so measure those here.
    function big(reason) {
      if (reason === 1) return true;               // a touchdown or a good 2 point conversion
      const ball = inst(world[N.master_ball]), match = inst(controllerId);
      if (reason === 0 && !isReturn(match) && BALL_DOWN.includes(Number(ball[N.state]))) {
        return (ball[N.xdead] - match[N.x_scrim]) * match[N.drivedir] / 20 > BIG_GAIN;
      }
      return !!world[N.replay_do];
    }
    const isReturn = (match) => Number(match[N.down]) === 99 || Number(match[N.kicking]) === 3;
    const on = as(false, start), off = window[start], shown = as(false, show), rec = as(false, record), over = as(true, end);
    const skipShow = window[show], skipRecord = window[record];
    // The mod draws the QB's running legs itself, so record him the way he looks, with his throwing arm on the side.
    const ARM = 'brbArm', REACH = 'brbReach', FLYING = 'brbFlying', SIGNS = 'brbSigns', NOTE = 'brbNote', arms = new Map(), reaches = new Map();
    let recorded = 0, ending = false, why = 0;
    const finish = () => { const match = inst(controllerId); window[end](match, match); };
    window[record] = function (self) {
      if (!mode()) return skipRecord.apply(this, arguments);
      recorded++;
      if (self === inst(world[N.master_ball])) {               // what the weather draws on the ball, and the signs that came up
        const result = rec.apply(this, arguments), frame = window[list](self[N.my_replay], window[count](self[N.my_replay]) - 1);
        if (frame) { frame[FLYING] = Number(self[N.state]) === BALL_IN_AIR ? 'flying' : self[N.holder] > 0 ? 'held' : ''; if (signs.length) frame[SIGNS] = signs.splice(0); if (story) frame[NOTE] = hooks.safe(() => story.note(self)); }
        return result;
      }
      if (story) hooks.safe(() => story.seen(self));
      const mod = window.__brb, pose = mod.poseOf && mod.poseOf(self), reach = mod.reachOf && mod.reachOf(self);
      if (!pose && !reach) return rec.apply(this, arguments);
      const result = pose ? mod.posed(self, pose, () => rec.apply(this, arguments)) : rec.apply(this, arguments);
      const frame = window[list](self[N.my_replay], window[count](self[N.my_replay]) - 1);
      if (frame && pose && pose.wind) frame[ARM] = pose.wind;
      if (frame && reach) frame[REACH] = reach;              // a one handed catch
      return result;
    };
    // Signs over players come back at the same moment of the replay. Dragging back shows them again.
    const pop = window.__brb && window.__brb.pop;
    let signs = [], seen = -1, ballIs = '';
    if (pop) window.__brb.pop = (...sign) => { if (mode() && !playing()) signs.push(sign); return pop(...sign); };
    function followBall(ball, frame) {
      const at = Math.trunc(world[N.replay_frame]);
      ballIs = (frame && frame[FLYING]) || '';
      if (at < seen) seen = at - 1;
      for (let i = seen + 1; pop && i <= at; i++) { const f = window[list](ball[N.my_replay], i); if (f && f[SIGNS]) f[SIGNS].forEach((sign) => pop(...sign)); }
      seen = at;
    }
    window[show] = function (self) {
      if (!mode() && !playing()) return skipShow.apply(this, arguments);
      // It plays over and over until you tap or press NEXT, so there is time to save it.
      if (!ending && playing() && world[N.replay_frame] >= window[count](self[N.my_replay]) && window[count](self[N.my_replay]) > 0) {
        ending = true;
        setTimeout(() => {                                                   // not halfway through a frame
          const mod = window.__brb;
          if (playing()) {
            if (saving()) mod.replayOver();
            world[N.replay_frame] = 0;
          }
          ending = false;
        }, 0);
      }
      // Playback asks for frames like 12.75. Phones cut that to 12, but browsers round it to 13, which makes players
      // jitter and crashes on the first and last frames.
      const get = window[list];
      window[list] = (id, index) => get(id, Math.trunc(index));
      try {
        const now = window[count](self[N.my_replay]) > 0 && window[list](self[N.my_replay], world[N.replay_frame]);
        reaches.set(self, now && now[REACH]);
        const result = shown.apply(this, arguments);
        const frame = window[count](self[N.my_replay]) > 0 && window[list](self[N.my_replay], world[N.replay_frame]);
        arms.set(self, frame && frame[ARM]);
        if (self === inst(world[N.master_ball])) { followBall(self, frame); if (story) story.shown(); }
        return result;
      } finally { window[list] = get; }
    };
    const playing = () => { try { return Number(inst(controllerId)[N.state]) === REPLAYING; } catch (e) { return false; } };
    if (window.__brb) window.__brb.replaying = () => (playing() ? arms : null);
    if (window.__brb) window.__brb.replayedBall = () => ballIs;
    if (window.__brb) window.__brb.replayedReach = (self) => reaches.get(self);
    window[end] = function () {                    // it sets up the next play, which should see a browser again
      if (saving()) return undefined;                 // no skipping while a highlight is saved
      return over.apply(this, arguments);
    };
    // What was written down with every moment. get: the game's own list, also while playback has it changed.
    const get = window[list], moments = () => inst(world[N.master_ball])[N.my_replay];
    const story = window.__brb ? installStory(N, inst, controllerId, hooks, team, {
      at: (i) => { const id = moments(), n = window[count](id), frame = n > 0 && get(id, Math.min(n - 1, Math.max(0, Math.trunc(i)))); return frame && frame[NOTE]; },
      all: () => { const id = moments(), out = []; for (let i = 0; i < window[count](id); i++) { const frame = get(id, i); out.push({ x: Number(frame[0]), note: frame[NOTE] }); } return out; },
    }) : null;
    const scoring = window.__brb && installHighlights(N, inst, controllerId, {
      story,
      lookUp: (map, key) => window[options](map, key),
      length: () => window[count](inst(world[N.master_ball])[N.my_replay]),
      reason: () => why,
      finish: () => { if (playing()) finish(); },
    });
    window[start] = function (self, other, reason) {
      if (story) hooks.safe(() => story.over(scoring(Number(reason))));
      let play = false;
      try { play = mode() === 2 || (mode() === 1 && big(Number(reason))); } catch (e) { console.warn('[brb] replay skipped', e); }
      if (!recorded) play = false;                 // nothing to show: the replay would sit still forever
      recorded = 0;
      arms.clear();
      signs = [];
      seen = -1;
      if (play && window.__brb && window.__brb.clearSigns) window.__brb.clearSigns();      // the ones still up belong to the end of the play
      reaches.clear();
      if (!play) return off.apply(this, arguments);
      why = Number(reason);
      const lookUp = window[options];              // the game asks for its own setting here: say "every play"
      window[options] = (map, key) => (key === 'op_replays' ? 2 : lookUp(map, key));
      try { return on.apply(this, arguments); } finally { window[options] = lookUp; }
    };
    // On phones a tap skips the replay and a sideways drag rewinds or speeds it up. Browsers never send the game those
    // gestures, so pass them on. The game reads the drag in its own pixels, 480 across. The mod's buttons are canvases too.
    let press = null;
    const saving = () => !!(window.__brb && window.__brb.filming && window.__brb.filming());      // it runs at normal speed then
    window.addEventListener('pointerdown', (e) => {
      press = playing() && e.target === document.querySelector('canvas') && e.isPrimary ? { x: e.clientX, y: e.clientY, at: performance.now(), dragged: false, wide: e.target.getBoundingClientRect().width } : null;
    }, true);
    window.addEventListener('pointermove', (e) => {
      if (!press || !e.isPrimary) return;
      const dx = (e.clientX - press.x) * 480 / press.wide;
      if (Math.abs(dx) > TAP_SLOP) press.dragged = true;
      if (playing()) world[N.replay_drag_x] = saving() ? 0 : dx;
    }, true);
    const release = (e) => {
      if (!press || !e.isPrimary) return;
      const tap = e.type === 'pointerup' && !press.dragged && performance.now() - press.at < 400;
      const { x, y, wide } = press;
      press = null;
      world[N.replay_drag_x] = 0;
      const frame = document.querySelector('canvas').getBoundingClientRect(), at = [(x - frame.left) * 480 / wide, (y - frame.top) * 480 / wide];
      if (tap && playing() && !(at[0] < BY_BUTTONS[0] && at[1] > BY_BUTTONS[1] && at[1] < BY_BUTTONS[2])) finish();
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    console.log('[brb] replays installed');
  }


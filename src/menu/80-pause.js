  // Pause: the game runs one frame per requestAnimationFrame, so holding those back freezes it.
  let paused = false, held = [];
  const native = window.requestAnimationFrame;
  const nextFrame = (callback) => native.call(window, callback);
  // While practice loads behind its cover, run frames back to back instead of one per screen refresh.
  let hurry = false;
  const queue = [], rush = new MessageChannel();
  rush.port1.onmessage = () => { const callback = queue.shift(); if (callback) callback(performance.now()); };
  const soon = (callback) => { queue.push(callback); rush.port2.postMessage(0); };
  // afterGame (90-placement.js) runs once the game has drawn, so the mod's buttons come and go in the same frame as the game's.
  let afterGame = () => {};
  const followed = (callback) => (time) => { try { callback(time); } finally { afterGame(); } };
  const gated = (callback) => (paused || toss ? held.push(callback) : hurry ? soon(callback) : nextFrame(followed(callback)));
  // The game calls its own saved copy of the function (under a different name in each build).
  function gateFrames() {
    for (const k of Object.keys(window)) {
      try { if (window[k] === native) window[k] = gated; } catch (e) { /* cross-origin frames */ }
    }
    window.requestAnimationFrame = gated;
  }

  const pause = surface(17, 15, 'cursor:pointer;');
  const pg = pause.getContext('2d');
  box(pg, 2, 0, 15, 13, '#000');
  pg.fillStyle = WHITE;
  pg.fillRect(7, 3, 2, 7);
  pg.fillRect(11, 3, 2, 7);

  // Next to it in practice: run the same play again, right now. R does the same.
  const redo = surface(17, 15, 'cursor:pointer;');
  const rg = redo.getContext('2d');
  box(rg, 2, 0, 15, 13, RED);
  rg.fillStyle = WHITE;
  ['..###..#', '.#...#.#', '#.....##', '#...####', '#.......', '#.....#.', '.#...#..', '..###...'].forEach((row, y) => {
    [...row].forEach((dot, x) => { if (dot === '#') rg.fillRect(x + 5, y + 3, 1, 1); });
  });
  // How far the last pass went in the air, from where it was thrown. It counts up while the ball flies.
  const thrown = surface(300, 40, 'pointer-events:none;');
  const tg = thrown.getContext('2d');
  let shown = null;
  function drawThrown() {
    const yards = practice.playing && practice.readout && practice.mode !== 'kicking' && !paused ? practice.thrown : null;
    if (yards === shown) return;
    shown = yards;
    if (yards !== null) {
      tg.clearRect(0, 0, 300, 40);
      tg.fillStyle = 'rgba(0,0,0,.65)';
      tg.fillRect(0, 0, 300, 40);
      text(tg, `THREW IT ${yards} YDS`, 150, 11, 0.5);
    }
    const canvas = document.querySelector('canvas');
    if (canvas) place(thrown, canvas, 165, 24, 150, 20, yards !== null);
  }
  function resetPlay() {
    setPaused(false);
    if (practice.active && practice.reset && !saving()) practice.reset();      // a highlight being saved needs its replay
  }

  const pauseMenu = surface(960, 540, 'cursor:pointer;');
  const mg = pauseMenu.getContext('2d');
  const RESUME = [390, 200, 180, 68], REPLAY = [330, 284, 300, 68], QUIT = [390, 368, 180, 68];
  const buttons = () => (practice.active ? [0, 3, 1, 2].map((i) => [40 + i * 223, 444, 211, 68]) : [RESUME, QUIT]);
  const SETUP = [40, 96, 430, 330], STATS = [490, 96, 430, 330];
  const pauseStep = (i) => 134 + (6 - steps().length) * 24 + i * 48;
  const pauseLess = (i) => [222, pauseStep(i), 56, 44], pauseMore = (i) => [398, pauseStep(i), 56, 44];
  function drawPause() {
    mg.imageSmoothingEnabled = false;
    mg.clearRect(0, 0, 960, 540);
    mg.fillStyle = practice.active ? BLUE : 'rgba(0,0,0,.65)';
    mg.fillRect(0, 0, 960, 540);
    const [resume, quit, redo, clear] = buttons();
    text(mg, practice.active ? 'PRACTICE' : 'PAUSED', 480, practice.active ? 19 : 130, 0.5, 2);
    button(mg, resume, RED, 'RESUME');
    button(mg, quit, RED, practice.active ? 'END PRACTICE' : 'QUIT MATCH');
    if (!practice.active) {
      button(mg, REPLAY, replays() ? RED : BLUE, `REPLAYS: ${REPLAYS[replays()]}`);
      text(mg, 'QUITTING HAS NO PENALTY.', 480, 452, 0.5);
      return;
    }
    button(mg, redo, RED, 'RESET PLAY');
    button(mg, clear, RED, 'RESET STATS');
    text(mg, 'CHANGES START NEXT PLAY, OR WHEN YOU RESET.', 480, 66, 0.5);
    panel(mg, SETUP);
    panel(mg, STATS);
    text(mg, 'SETUP', SETUP[0] + SETUP[2] / 2, 108, 0.5);
    steps().forEach(([label, value], i) => {
      const y = pauseStep(i) + 13;
      text(mg, label, 58, y);
      button(mg, pauseLess(i), RED, '<');
      text(mg, value(), 340, y, 0.5);
      button(mg, pauseMore(i), RED, '>');
    });
    text(mg, 'STATS', STATS[0] + STATS[2] / 2, 108, 0.5);
    const s = practice.stats;
    if (!s) { text(mg, 'NOT AVAILABLE', STATS[0] + STATS[2] / 2, 250, 0.5); return; }
    const lines = practice.mode === 'kicking' ? [['FIELD GOALS', `${s.kicked} OF ${s.kicks}`], ['MISSED', s.kicks - s.kicked], ['LONGEST', s.kickLongest]] : [
      ['COMPLETIONS', `${s.complete} OF ${s.attempts}`], ['PASS YARDS', s.yards], ['PASS TDS', s.touchdowns], ['LONGEST PASS', s.longest],
      ['INTERCEPTIONS', s.int], ['SACKS', s.sacked], ['RUSHES', s.rush_attempts], ['RUSH YARDS', s.rush_yards], ['RUSH TDS', s.rush_touchdowns],
    ];
    lines.forEach(([label, value], i) => {
      text(mg, label, 508, 144 + i * 31);
      text(mg, String(typeof value === 'number' ? Math.round(value) : value), 902, 144 + i * 31, 1);
    });
  }

  function setPaused(on) {
    if (on) { gateFrames(); drawPause(); }
    paused = on;
    if (film && on && film.recorder.state === 'recording') film.recorder.pause();      // followFilm starts it again
    if (!on) held.splice(0).forEach(nextFrame);
    update();                                        // the game's frames stand still, so nothing else would show it at once
  }
  pause.addEventListener('click', () => setPaused(true));
  redo.addEventListener('click', resetPlay);
  pauseMenu.addEventListener('click', (e) => {
    const r = pauseMenu.getBoundingClientRect();
    const px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h;
    const [resume, quit, again, clear] = buttons();
    if (again && hit(again)) resetPlay();
    else if (clear && hit(clear)) { Object.keys(practice.stats || {}).forEach((stat) => { practice.stats[stat] = 0; }); drawPause(); }
    else if (hit(resume)) setPaused(false);
    else if (!practice.active && hit(REPLAY)) { settings.replays = (replays() + 1) % REPLAYS.length; save(); drawPause(); }
    else if (hit(quit)) location.reload();           // nothing is saved mid-match

  });
  // The practice arrows act on press, and while held repeat faster and faster.
  let repeat = 0;
  const release = () => clearTimeout(repeat);
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, release, true);
  function holdable(node, width, height, arrows, redraw) {
    node.addEventListener('pointerdown', (e) => {
      const r = node.getBoundingClientRect();
      const px = (e.clientX - r.left) * width / r.width, py = (e.clientY - r.top) * height / r.height;
      const found = arrows().find(([[x, y, w, h]]) => px >= x && px <= x + w && py >= y && py <= y + h);
      release();
      if (!found) return;
      let wait = 400;
      const go = (delay) => {
        found[1]();
        redraw();
        repeat = setTimeout(() => { wait = wait === 400 ? 160 : Math.max(35, wait * 0.82); go(wait); }, delay);
      };
      go(wait);
    });
  }
  const arrowsFor = (down, up) => steps().flatMap(([, , step], i) => [[down(i), () => step(-1)], [up(i), () => step(1)]]);
  holdable(page, 960, 540, () => (pageOpen && onPractice ? arrowsFor(less, more) : []), drawPage);
  holdable(pauseMenu, 960, 540, () => (paused && practice.active ? arrowsFor(pauseLess, pauseMore) : []), drawPause);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && (paused || pause.style.display === 'block')) setPaused(!paused);
    if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && !paused && redo.style.display === 'block') resetPlay();
  });

  // Clicks on the mod's screens must not reach the game.
  for (const node of [open, page, pause, redo, pauseMenu, calls, favorite, reel, tossPage]) {
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) {
      node.addEventListener(type, (e) => e.stopPropagation());
    }
  }


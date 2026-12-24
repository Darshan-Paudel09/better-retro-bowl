  // Practice is played inside a match. From here on nothing is saved (see lockSave above), and the
  // only way out is a reload, which puts the career back exactly as it was.
  const FAILED = 'brb.practice.failed';               // for this tab only: practice had to give up and reload
  let practiceNote = '';
  try { if (sessionStorage.getItem(FAILED)) practiceNote = 'IT DID NOT LOAD LAST TIME. TRY AGAIN.'; sessionStorage.removeItem(FAILED); } catch (e) { /* no note */ }
  function startPractice() {
    if (practice.hasCareer && !practice.hasCareer()) { practiceNote = 'LOAD YOUR CAREER FIRST.'; drawPage(); return; }
    let safe = false;
    try { safe = lockSave(); } catch (e) { console.warn('[brb] could not protect the save', e); }
    if (!safe) { practiceNote = 'YOUR SAVE COULD NOT BE PROTECTED HERE.'; drawPage(); return; }   // never practice on an unprotected save
    practice.active = true;
    if (practice.begin) practice.begin();
    pageOpen = false;
    // The game has to pass through its own screens to build a match, so cover them until it is ready.
    const cover = surface(960, 540, `pointer-events:none;object-fit:contain;background:${BLUE};left:0;top:0;width:100vw;height:100vh;`);
    const g = cover.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, 'LOADING PRACTICE', 480, 215, 0.5, 2);
    // The bar follows the screens the game has reached, and creeps toward the next one while it waits.
    const BLOCKS = 20, BAR = [300, 275, 360, 34];
    let reached = 0, shown = 0, drawn = -1;
    const drawBar = () => {
      const blocks = Math.floor(shown * BLOCKS);
      if (blocks === drawn) return;
      drawn = blocks;
      const [x, y, w, h] = BAR;
      g.fillStyle = WHITE;
      g.fillRect(x, y, w, h);
      g.fillStyle = '#000';
      g.fillRect(x + 4, y + 4, w - 8, h - 8);
      g.fillStyle = RED;
      for (let i = 0; i < blocks; i++) g.fillRect(x + 12 + i * 17, y + 8, 13, h - 16);
    };
    const progress = (name) => {
      const step = name === 'rm_match' ? 0.75 : /pre/.test(name) ? 0.5 : name === 'rm_home' ? 0.25 : 0;
      reached = Math.max(reached, step);
      shown = Math.max(shown, reached) + (reached + 0.23 - Math.max(shown, reached)) * 0.04;
      drawBar();
    };
    drawBar();
    cover.style.display = 'block';
    gateFrames();
    hurry = true;
    let frame = 0;
    (function count() { frame++; if (hurry) requestAnimationFrame(count); })();
    const until = Date.now() + 30000;
    let last = null, since = 0;
    let jumped = 0;                                       // when it went straight to the match
    try { if (practice.jump && practice.jump()) jumped = Date.now(); } catch (e) { console.warn('[brb] could not go straight to a match', e); }
    const walk = setInterval(() => {
      const name = room(), now = Date.now();
      if (name !== last) { last = name; since = frame; }
      progress(name || '');
      if (practice.playing) {
        clearInterval(walk);
        hurry = false;
        shown = 1;
        drawBar();
        setTimeout(() => cover.remove(), 120);            // long enough to see it fill
      } else if (now > until) {
        clearInterval(walk);
        try { sessionStorage.setItem(FAILED, '1'); } catch (e) { /* no note, then */ }
        location.reload();                                // no match to be had: discard and start over
      } else if (frame - since < 6) return;               // give a new screen a moment before pressing
      else if (jumped && /pre/.test(name)) { since = frame + 40; practice.play(); }
      else if (jumped && now - jumped < 6000 && name !== 'rm_match') return;   // on its way
      else {
        since = frame + 40;                               // and press again only if nothing happened
        if (name === 'rm_match') {
          if (!practice.started) try { practice.receive(); } catch (e) { console.warn('[brb] could not set the kickoff', e); }
          practice.started = true;
          tap(480, 405);                                                                   // Receive
        }
        else if (name === 'rm_options' || name === 'rm_options2') tap(50, 498);            // Home
        else if (name === 'rm_home' || /pre/.test(name)) tap(855, 498);                    // Continue, then Play
      }
    }, 10);
  }
  open.addEventListener('click', () => { pageOpen = true; onPractice = false; onPlays = null; info = -1; onCheats = null; onClips = false; drawPage(); });
  page.addEventListener('click', (e) => {
    const r = page.getBoundingClientRect();
    const px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h;
    if (info >= 0) {                                  // only OK works while an explanation is up
      if (hit(OK)) { info = -1; drawPage(); }
      return;
    }
    if (onPractice) {
      if (hit(BACK)) onPractice = false;
      else if (hit(START) && practice.ready && room) return startPractice();
      drawPage();
      return;
    }
    if (onPlays) { clickPlays(hit); drawPage(); return; }
    if (onCheats) { clickCheats(hit); drawPage(); return; }
    if (onClips) { clickClips(hit); drawPage(); return; }
    if (hit(spotOf(HIGHLIGHTS_AT))) { openClips(); drawPage(); return; }
    if (hit(spotOf(TEAM_AT))) { onCheats = 'team'; teamNote = ''; drawPage(); return; }
    if (hit(CHEATS)) { onCheats = cheatsOn() ? 'menu' : 'ask'; teamNote = ''; drawPage(); return; }
    if (hit(spotOf(PLAYBOOK_AT))) {
      if (!settings.myPlays) { settings.myPlays = true; save(); }       // it says OFF: this switches both on
      onPlays = 'plays';
      drawPage();
      return;
    }
    if (hit(PRACTICE)) { onPractice = true; drawPage(); return; }
    if (hit(BACK)) { pageOpen = false; return; }
    const picked = PAGE_TABS.findIndex(hit);
    if (picked >= 0) { modPage = picked; drawPage(); return; }
    gridOf(modPage).forEach((i) => {
      if (i === undefined || i > REPLAYS_AT) return;
      const [name] = FEATURES[i] || ['replays'];
      if (hit(infoOf(i))) { info = i; drawPage(); return; }
      if (!hit(spotOf(i))) return;
      if (name === 'bonus') nextBonus();
      else settings[name] = name === 'replays' ? (replays() + 1) % REPLAYS.length : name === 'clutch' ? (clutch() + 1) % CLUTCH.length : !settings[name];
      save();
      if (name === 'legend' && window.__brb.showLevel) window.__brb.showLevel();
      drawPage();
    });
  });


  // The current screen: the runtime keeps its name ("rm_home", "rm_match", ...) on one object.
  let room = null;
  function findRoom() {
    for (const k of Object.keys(window)) {
      try {
        const v = window[k];
        if (!v || typeof v !== 'object' || v.window === v) continue;
        for (const p of Object.keys(v).slice(0, 200)) {
          if (typeof v[p] === 'string' && /^rm_/.test(v[p])) {
            return () => { try { return window[k][p]; } catch (e) { return ''; } };  // the object is replaced per screen
          }
        }
      } catch (e) { /* cross-origin frames */ }
    }
    return null;
  }

  // Where the game is on the page. Asking makes the browser work out the page again, and some signs move every frame.
  let where = null, whereAt = -1000;
  const boxUp = () => !!((window.__brb.boxOpen && window.__brb.boxOpen()) || (window.__brb.editing && window.__brb.editing()));      // one of the game's own messages is up, or its EDITOR
  function gameRect(canvas) {
    const now = performance.now();
    if (now - whereAt > 250) { where = canvas.getBoundingClientRect(); whereAt = now; }
    return where;
  }

  // Place an element over the game, in half game pixels.
  function place(node, canvas, x, y, w, h, show) {
    const display = show ? 'block' : 'none';
    if (node.style.display !== display) node.style.display = display;
    if (!show) return;
    const r = gameRect(canvas), sx = r.width / 480, sy = r.height / 270;
    const spot = [r.left + x * sx, r.top + y * sy, w * sx, h * sy].map((v) => `${v}px`);
    if (node.brbSpot === spot.join()) return;      // unchanged: writing styles would make the page lay out again
    node.brbSpot = spot.join();
    [node.style.left, node.style.top, node.style.width, node.style.height] = spot;
  }
  drawOpen();
  loadArt(() => { drawOpen(); drawBadgeOpen(); drawSpotOpen(); if (spotsUp) drawSpots(); wornShown = ''; if (badgesOpen) drawBadges(); drawSeasonOpen(); drawCareerOpen(); if (seasonsUp) drawSeasons(); drawTitle(); if (pageOpen) drawPage(); });
  practice.show = drawThrown;
  moveRing();
  let playing = false;
  const started = Date.now();
  function update() {
    const canvas = document.querySelector('canvas');   // the game's: it comes before the mod's
    if (!canvas) return;
    if (!room) room = findRoom();
    // If a site's build hides the screen name, keep the buttons reachable after a while.
    const lost = !room && Date.now() - started > 20000;
    const name = room ? room() : '';
    const inOptions = name === 'rm_options' || name === 'rm_options2';
    if (!inOptions && !lost && !(whose && name === 'rm_stats_player')) pageOpen = false;
    if (!pageOpen && whose) { whose = null; onClips = false; pictures.clear(); }
    const boxed = boxUp() || !!toss;
    place(open, canvas, 170, 128, 145, 34, (inOptions || lost) && !pageOpen && !boxed);
    place(page, canvas, 0, 0, 480, 270, pageOpen);
    if (clip && !pageOpen) closeClip();
    place(reel, canvas, ...SCREEN.map((v) => v / 2), !!clip && !!reel.src);
    const behind = name === 'rm_home' ? BLUE : '#000';
    if (behind !== backdrop) { backdrop = behind; drawTitle(); }
    place(title, canvas, 155, 7.5, 170, 17, !!art.fonts.fnt_tecmo && /^rm_(title|master|home)$/.test(name)
      && !(boxed && typeof window.gml_Script_s_qb_run === 'function'));          // newer builds welcome you on this page, under another title
    const inMatch = (name === 'rm_match' || lost) && (!practice.active || practice.playing);
    if (practice.started && name && name !== 'rm_match') location.reload();   // never carry a practice back
    place(pause, canvas, 292, 2, 17, 15, inMatch && !paused && !boxed);       // the game dims behind a message, these can't
    place(redo, canvas, 312, 2, 17, 15, inMatch && !paused && !boxed && practice.playing);
    if (name === 'rm_match') { if (!playing && bookOf()) { playing = true; bookOf().newGame(); } } else if (name) playing = false;   // a new game: every play is ready again
    if (aiming && name && name !== 'rm_match' && window.__brb.refit) window.__brb.refit();
    aiming = name === 'rm_match';
    drawFavorite();
    const onReplay = inMatch && !paused && !boxed && replayUp();
    place(favorite, canvas, 8, 42, 88, 20, onReplay && favoriteUp());          // top left, under the replay mark and the weather: the level's name is at the bottom right
    place(nextSign, canvas, 100, 42, 50, 20, onReplay && nextUp());
    drawCalls(canvas, inMatch && !boxed);
    placeStick(canvas, inMatch && !paused && !boxed && !replayUp());
    drawSky(canvas, inMatch && !paused && !boxed);
    if (!inMatch) clearPops();
    if (window.__brb.statTabs) window.__brb.statTabs(name === 'rm_stats_player');
    const onProfile = name === 'rm_profile_player', his = onProfile ? profileOf() : null;
    if (his) drawWorn(his);
    if (!onProfile) { badgesOpen = false; if (window.__brb.leftProfile) window.__brb.leftProfile(); }
    place(badgeWorn, canvas, ...WORN_SPOT, !!his && !badgesOpen && !boxed);
    const badgeAt = onProfile && window.__brb.badgeSpot && window.__brb.badgeSpot();      // src/field/43-button-rows.js makes the room
    place(badgeOpen, canvas, ...(badgeAt || [0, 0, 1, 1]), !!badgeAt && !badgesOpen && !boxed);
    place(badgePage, canvas, 0, 0, 480, 270, badgesOpen);
    const canSwitch = name === 'rm_roster' && !!spotsOf();
    if (!canSwitch) spotsUp = false;
    place(spotOpen, canvas, ...SWITCH_AT, canSwitch && !spotsUp && !boxed);
    place(spotPage, canvas, 0, 0, 480, 270, spotsUp);
    const shown = name === 'rm_stats_player' && window.__brb.bySeason ? window.__brb.bySeason() : null, onStats = !!shown;
    if (!onStats) seasonsUp = false;
    else if (seasonsUp && shown.id !== seasonOf) drawSeasons();
    const seasonAtRow = onStats && window.__brb.seasonSpot && window.__brb.seasonSpot();
    if (seasonAtRow && seasonOpen.width !== seasonAtRow[2] * 2) drawSeasonOpen(seasonAtRow[2] * 2);
    place(seasonOpen, canvas, ...(seasonAtRow || [0, 0, 1, 1]), !!seasonAtRow && !seasonsUp && !pageOpen && !boxed);
    const career = onStats && !seasonsUp && !boxed && !pageOpen && anyOf(shown);
    place(careerOpen, canvas, ...CAREER_AT, career);
    place(seasonPage, canvas, 0, 0, 480, 270, seasonsUp);
    place(pauseMenu, canvas, 0, 0, 480, 270, paused);
    place(tossPage, canvas, 0, 0, 480, 270, !!toss);
  }
  setInterval(() => {
    const name = room ? room() : '';
    if (window.__brb.careerNow && !practice.active && !practice.started && name && !/^rm_(title|master)$/.test(name)) openCareer(window.__brb.careerNow());
    drawThrown();
    hideAds();
    update();
  }, 150);
  // Right after each frame of the game: a new screen, a message, the snap. Waiting for the timer would leave a button behind.
  let before = '';
  window.__brb.roomName = () => (room ? room() : '');
  afterGame = () => {
    if (!room) return;
    followFilm();
    const now = `${room()}|${pageOpen}|${badgesOpen}|${spotsUp}|${seasonsUp}|${boxUp()}|${favoriteUp()}|${replayUp()}|${nextUp()}|${ready.length > 0 && bookOf().snapped()}|${BY_TOUCH && !!window.__brb.stickWanted && window.__brb.stickWanted()}`;
    if (now !== before) { before = now; update(); }
  };
  gateFrames();                                      // from the start: without it the buttons only follow the timer above
  // The page moved or changed size: put everything back over the game at once.
  const moved = () => { whereAt = -1000; update(); };
  window.addEventListener('resize', moved);
  window.addEventListener('scroll', moved, { capture: true, passive: true });
  const game = document.querySelector('canvas');
  if (game && window.ResizeObserver) new ResizeObserver(moved).observe(game);

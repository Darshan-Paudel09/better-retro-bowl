  // Season highlights. Every replay is filmed off the game's own canvas from its first frame, and thrown away unless you press
  // FAVORITE, so saving only waits for the rest of the play. NEXT while it saves runs that
  // three times as fast: the clip remembers from when, and plays that part slower. Only the play at normal speed is filmed, once and in order: the film stops while
  // you hold, rewind or speed up, and carries on where it stopped. A highlight is a short video: it looks the same for good, plays without a match, and can be saved as a file.
  // They live in the browser's database for this site. localStorage holds about 5 MB, and the career needs that.
  // Two tables with the same ids: clips (what the list shows) and videos, so the list never loads a video.
  const FILM_TYPES = ['video/mp4;codecs=avc1.42E033', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm'];
  const FAST = 3, STEP = 0.25;                                  // how far a replay moves in one frame of the game, at normal speed
  const filmType = window.MediaRecorder && window.indexedDB && HTMLCanvasElement.prototype.captureStream && FILM_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
  let shelf = null;
  const openShelf = () => shelf || (shelf = new Promise((done, fail) => {
    const ask = indexedDB.open('brb.highlights', 1);
    ask.onupgradeneeded = () => { ask.result.createObjectStore('clips', { keyPath: 'id' }); ask.result.createObjectStore('videos'); };
    ask.onsuccess = () => done(ask.result);
    ask.onerror = () => { shelf = null; fail(ask.error); };
  }));
  // work gets both tables and may return a request, whose result this resolves to once everything is written.
  const onShelf = async (mode, work) => {
    const db = await openShelf();
    return new Promise((done, fail) => {
      const t = db.transaction(['clips', 'videos'], mode), ask = work(t.objectStore('clips'), t.objectStore('videos'));
      t.oncomplete = () => done(ask && ask.result);
      t.onabort = t.onerror = () => fail(t.error);
    });
  };

  // ----- the button on a replay -----
  // Two small signs like the pause button: a star that is on once the replay is saved, and NEXT. Pressing the star again takes it back.
  const STAR = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.###.###.', '.#.....#.'], GO = ['#....', '###..', '#####', '###..', '#....'];
  const favorite = surface(176, 40, 'cursor:pointer;'), nextSign = surface(100, 40, 'cursor:pointer;');
  let film = null, justSaved = 0, keeping = false, favNote = '', favUntil = 0, favShown = null, restUntil = 0;
  const saving = () => !!film && film.wanted;
  window.__brb.filming = saving;                // the replay can't be skipped meanwhile
  const replayUp = () => !!(window.__brb.replaying && window.__brb.replaying());
  const hurried = () => saving() && film.hurry;
  const favoriteUp = () => !!filmType && replayUp();
  const nextUp = () => replayUp() && !hurried() && !keeping;
  function sign(node, icon, color, label) {
    const g = node.getContext('2d'), w = node.width, h = node.height;
    g.clearRect(0, 0, w, h);
    stepped(g, WHITE, 0, 0, w, h, 4);
    stepped(g, '#000', 4, 4, w - 8, h - 8, 2);
    const wide = icon[0].length * 2, left = Math.round((w - wide - 8 - measure(label, 1)) / 2), top = Math.round((h - icon.length * 2) / 2);
    g.fillStyle = color;
    icon.forEach((row, y) => [...row].forEach((dot, x) => { if (dot === '#') g.fillRect(left + x * 2, top + y * 2, 2, 2); }));
    text(g, label, left + wide + 8, 13);
  }
  function drawFavorite() {
    const label = saving() || keeping ? 'SAVING' : performance.now() < favUntil ? favNote : justSaved ? 'SAVED' : 'FAVORITE';
    if (label === favShown || !art.fonts.fnt_tecmo) return;
    favShown = label;
    sign(favorite, STAR, label === 'SAVING' || label === 'SAVED' ? '#ffe14d' : '#8c8c8c', label);
    sign(nextSign, GO, WHITE, 'NEXT');
  }
  const tell = (note) => { favNote = note; favUntil = performance.now() + 1800; };
  let filmed = false;                                 // this replay has been filmed already
  function startFilm() {
    filmed = true;
    let tracks = [];
    try {
      const stream = document.querySelector('canvas').captureStream(60), parts = [];
      tracks = stream.getTracks();
      const recorder = new MediaRecorder(stream, { mimeType: filmType, videoBitsPerSecond: 4000000 });
      const at = window.__brb.replayAt();
      const mine = { recorder, picture: '', wanted: null, at, upTo: at, ran: 0, last: 0, rates: [] };      // wanted: what happened in it, once you press FAVORITE. upTo: the replay is on film up to here. ran: how long it is, in seconds. rates: from when it plays at which speed
      recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      recorder.onerror = (e) => { console.warn('[brb] could not film the replay', e.error); if (film === mine) endFilm(); };
      recorder.onstop = () => {
        tracks.forEach((track) => track.stop());
        if (mine.wanted) keepClip({ ...mine.wanted, id: Date.now(), type: filmType.split(';')[0], picture: mine.picture, rates: mine.rates }, new Blob(parts, { type: filmType.split(';')[0] }));
      };
      recorder.start();
      film = mine;
    } catch (e) {
      console.warn('[brb] could not film the replay', e);
      tracks.forEach((track) => track.stop());
    }
  }
  favorite.addEventListener('click', () => {
    if (keeping || performance.now() < Math.max(favUntil, restUntil)) return;
    restUntil = performance.now() + 500;                                       // a double click is one click
    if (saving()) { forget(); return; }
    if (justSaved) { takeBack(); return; }
    if (!film) { window.__brb.seekReplay(0); startFilm(); }
    else if (film.at !== film.upTo) { window.__brb.seekReplay(film.upTo); film.at = film.upTo; }      // you moved it: go on from where the film stopped
    try { film.wanted = window.__brb.replayAbout(); } catch (e) { console.warn('[brb] could not save the replay', e); endFilm(); tell('NOT SAVED'); }
    drawFavorite();
  });
  // Pressed by accident: it goes on as a replay nobody saved.
  function forget() { film.wanted = null; film.hurry = false; pace(1); drawFavorite(); update(); }
  // From here on the film plays at this speed: 1, or 1 / FAST for what was filmed fast.
  const pace = (rate) => { const { rates, ran } = film; if ((rates.length ? rates[rates.length - 1][1] : 1) !== rate) rates.push([ran, rate]); };
  function takeBack() {
    const id = justSaved;
    justSaved = 0;
    throwOut(id).then(() => tell('REMOVED'), (e) => { console.warn('[brb] could not delete the highlight', e); justSaved = id; }).then(() => { drawFavorite(); update(); });
  }
  nextSign.addEventListener('click', () => {
    if (!nextUp()) return;
    if (saving()) { film.hurry = true; update(); } else window.__brb.endReplay();
  });
  const throwOut = (id) => onShelf('readwrite', (list, videos) => { list.delete(id); videos.delete(id); }).then(() => { knownOf = null; });
  function endFilm() {
    if (!film) return;
    const { recorder, wanted } = film;
    if (wanted && !film.picture) snap();
    film = null;
    if (recorder.state !== 'inactive') { keeping = !!wanted; recorder.stop(); }
  }
  window.__brb.replayOver = endFilm;
  // A small picture for the list, late in the play. Only right after the game has drawn: its canvas is empty at any other time.
  function snap() {
    const small = document.createElement('canvas');
    small.width = 448;
    small.height = 232;
    const game = document.querySelector('canvas'), w = Math.min(game.width, game.height * 448 / 232), h = w * 232 / 448;
    small.getContext('2d').drawImage(game, (game.width - w) / 2, (game.height - h) / 2, w, h, 0, 0, 448, 232);
    film.picture = small.toDataURL('image/jpeg', 0.8);
  }
  function followFilm() {
    const up = favoriteUp();
    if (film && !up) endFilm();                       // the replay is over, or you left the match
    if (!up) { filmed = false; justSaved = 0; return; }
    if (!film && !filmed) startFilm();
    if (!film) return;
    const now = performance.now();
    if (film.recorder.state === 'recording' && film.last) film.ran += (now - film.last) / 1000;
    film.last = now;
    let at = window.__brb.replayAt();
    const step = at - film.at;
    if (!step) return;
    if (film.wanted) {                                // holding doesn't slow it down, and NEXT makes the rest go by faster
      const speed = film.hurry ? FAST : 1;
      pace(1 / speed);
      at = Math.max(at, Math.min(film.at + STEP * speed, window.__brb.replayLength() - 1));
      window.__brb.seekReplay(at);
    }
    const next = !!film.wanted || (Math.abs(step - STEP) < 0.01 && at > film.upTo && at <= film.upTo + STEP + 0.01);
    film.at = at;
    const roll = next && !paused;                     // a last frame can still come after you pause
    if (film.recorder.state === (roll ? 'paused' : 'recording')) film.recorder[roll ? 'resume' : 'pause']();
    if (!next) return;
    film.upTo = at;
    if (!film.picture && window.__brb.replayShare() > 0.8) try { snap(); } catch (e) { film.picture = ' '; }
  }
  async function keepClip(clip, video) {
    try {
      if (!video.size) throw new Error('the video is empty');
      clip.big = window.__brb.playMark(clip.play) || clip.big;
      await onShelf('readwrite', (clips, videos) => { clips.put(clip); videos.put(video, clip.id); });
      justSaved = clip.id;
      knownOf = null;
    } catch (e) { console.warn('[brb] could not save the highlight', e); tell('NOT SAVED'); }
    keeping = false;
    drawFavorite();
  }

  // A play turned out to matter more: the touchdown the extra point won it with, or the last score that took the lead.
  window.__brb.playMarked = (plays, big) => {
    onShelf('readwrite', (list) => {
      const ask = list.openCursor();
      ask.onsuccess = () => {
        const at = ask.result;
        if (!at) return;
        if (plays.includes(at.value.play)) at.update({ ...at.value, big });
        at.continue();
      };
    }).catch((e) => console.warn('[brb] could not update the highlight', e));
  };
  // His number for life can go to a new player once he is gone, so one of his names has to fit too. You can change those.
  const isHis = (c, him) => (c.who || []).some((one) => one.id === him.id && (one.first === him.first || one.last === him.last));
  // This career's highlights, for the button on a player's stats. Read again after one is added or thrown out.
  let known = [], knownOf = null;
  function anyOf(him) {
    if (!filmType || !career) return false;
    if (knownOf !== career) {
      const mine = knownOf = career;
      known = [];
      onShelf('readonly', (list) => list.getAll()).then((all) => { if (knownOf === mine) known = all.filter((c) => c.career === mine).map(({ who }) => ({ who })); }, (e) => console.warn('[brb] could not read the highlights', e));
    }
    return known.some((c) => isHis(c, him));
  }

  // ----- the pages: a season's list, or a player's, and one highlight -----
  const PER_PAGE = 6;
  const clipAt = (i) => [98 + (i % 3) * 264, 112 + Math.floor(i / 3) * 174, 236, 168];
  const SEASON_LESS = [290, 54, 64, 50], SEASON_MORE = [606, 54, 64, 50], PAGE_LESS = [350, 472, 64, 50], PAGE_MORE = [546, 472, 64, 50];
  const KEEP_FILE = [406, 464, 204, 68], THROW_OUT = [773, 464, 168, 68], SCREEN = [150, 58, 700, 394];
  const PLAY_ALL = [680, 48, 182, 56], RUN_LESS = [406, 472, 64, 50], RUN_MORE = [610, 472, 64, 50];
  const reel = document.createElement('video');
  reel.style.cssText = 'position:fixed;z-index:2147483647;display:none;background:#000;cursor:pointer;';
  Object.assign(reel, { loop: true, muted: true, playsInline: true });
  reel.addEventListener('click', () => { if (making) return; if (reel.paused) reel.play(); else reel.pause(); });
  document.body.append(reel);
  reel.addEventListener('ended', () => { if (run && loaded === clip) step(1); });
  let run = null, loaded = null;                      // PLAY ALL: the highlights in the order they happened, and which one is on. loaded: the one in the player
  let whose = null;                                    // whose highlights these are, or null for a season's
  let onClips = false, clips = null, season = 1, clipPage = 0, clip = null, sure = false, clipNote = '';
  const pictures = new Map();                         // by highlight, while the page is open
  // The part that was filmed fast plays at the speed it had.
  function keepPace(picked) {
    if (clip !== picked || !reel.src) return;
    const rate = ((clip.rates || []).filter(([from]) => from <= reel.currentTime).pop() || [0, 1])[1];
    if (reel.playbackRate !== rate) reel.playbackRate = rate;
    nextFrame(() => keepPace(picked));
  }
  // The file to keep has to have the right speed in itself, so a clip with a fast part is played through once and filmed.
  let making = false;
  const rightSpeed = () => new Promise((done, fail) => {
    const recorder = new MediaRecorder(reel.captureStream(), { mimeType: filmType, videoBitsPerSecond: 4000000 }), parts = [];
    recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    recorder.onstop = () => { reel.loop = true; if (clip) { reel.play().catch(() => {}); done(new Blob(parts, { type: filmType.split(';')[0] })); } else fail(new Error('closed')); };
    recorder.onerror = (e) => fail(e.error);
    reel.onended = reel.onemptied = () => { reel.onended = reel.onemptied = null; if (recorder.state !== 'inactive') recorder.stop(); };
    reel.loop = false;
    reel.pause();
    reel.currentTime = 0;
    reel.onseeked = () => { reel.onseeked = null; recorder.start(); reel.play().catch(fail); };
  });
  const seasons = () => [...new Set(clips.map((c) => c.year))].sort((a, b) => a - b);
  const ofSeason = () => (whose ? clips : clips.filter((c) => c.year === season));
  const pages = () => Math.max(1, Math.ceil(ofSeason().length / PER_PAGE));
  async function openClips(him = null) {
    whose = him;
    onClips = true;
    clips = null;
    clipNote = '';
    clipPage = 0;
    try {
      const all = await onShelf('readonly', (list) => list.getAll());
      if (whose !== him) return;                         // closed again meanwhile
      clips = all.filter((c) => c.career === career && (!him || isHis(c, him))).sort((a, b) => b.id - a.id);
      season = seasons().pop() || 1;
    } catch (e) { console.warn('[brb] could not read the highlights', e); clips = []; clipNote = 'YOUR HIGHLIGHTS COULD NOT BE READ.'; }
    if (pageOpen && onClips && whose && clips.length) playAll();
    if (pageOpen && onClips) drawPage();
  }
  // From his stats: his career's highlights start right away, and Back shows them all.
  function openCareerClips() {
    const him = whoseStats();
    if (!him) return;
    pageOpen = true;
    openClips(him);
    drawPage();
    update();
  }
  // On his stats page, at the bottom of his career's, when he has any.
  const CAREER_AT = [327, 203, 130, 16], careerOpen = surface(260, 32, 'cursor:pointer;');
  function drawCareerOpen() {
    const g = careerOpen.getContext('2d');
    g.clearRect(0, 0, 260, 32);
    stepped(g, WHITE, 0, 0, 260, 32, 4);
    stepped(g, RED, 4, 4, 252, 24, 2);
    text(g, 'HIGHLIGHTS', 130, 9, 0.5);
  }
  careerOpen.addEventListener('click', openCareerClips);
  function unload() { if (reel.src) { reel.pause(); URL.revokeObjectURL(reel.src); reel.removeAttribute('src'); reel.load(); } loaded = null; }
  function closeClip() {
    unload();
    clip = run = null;
    reel.loop = true;
    sure = false;
    reel.style.display = 'none';
  }
  function playAll() { run = { list: ofSeason().reverse(), at: -1 }; reel.loop = false; step(1); }
  // The next highlight, or the one before. After the last one you are back at the list.
  function step(by) {
    const next = run.list[run.at + by];
    if (!next) closeClip();
    else { run.at += by; run.by = by; openClip(next); }
    if (pageOpen && onClips) drawPage();
  }
  // A video that is gone is passed over, in the direction you were going.
  function leaveOut() {
    run.list.splice(run.at, 1);
    if (run.by < 0 && run.at > 0) { step(-1); return; }
    run.at--;
    step(1);
  }
  async function openClip(picked) {
    clip = picked;
    clipNote = '';
    try {
      const video = await onShelf('readonly', (list, videos) => videos.get(picked.id));
      if (clip !== picked) return;                    // closed again meanwhile
      if (!video) throw new Error('the video is gone');
      const old = reel.src;
      reel.src = URL.createObjectURL(video);          // straight from one to the next, without hiding it in between
      if (old) URL.revokeObjectURL(old);
      loaded = picked;
      reel.play().catch(() => {});                    // a click plays it then
      keepPace(picked);
      update();
    } catch (e) { console.warn('[brb] could not open the highlight', e); if (clip !== picked) return; if (run) { leaveOut(); return; } clipNote = 'THIS VIDEO COULD NOT BE OPENED.'; drawPage(); }
  }
  const whenOf = (c) => c.practice ? 'PRACTICE' : `${c.round || `WEEK ${c.week}`}${c.round && c.round.length > 9 ? '' : ' VS'} ${c.them}`;     // it has to fit on a card
  const scoreOf = (c) => `${c.score}${c.clock ? ` ${c.clock}` : ''}`;
  // What it meant, when it decided the game: GAME WINNER, GAME TYING TD.
  const BIG = { winner: 'GAME WINNER', tying: 'GAME TYING', ahead: 'GO AHEAD' };
  const kindOf = (c) => (/TOUCHDOWN|TD/.test(c.label) ? ' TD' : /FIELD GOAL/.test(c.label) ? ' FG' : c.points === 2 ? ' 2 PTS' : ' KICK');
  const headOf = (c) => (c.big ? BIG[c.big] + (c.big === 'winner' ? '' : kindOf(c)) : c.label);
  const leftOf = (c) => (c.big && c.left ? `, ${c.left} LEFT${c.quarter > 4 ? ' IN OT' : ''}` : '');
  const namesOf = (c) => (c.who || []).map((one) => one.name).join(' TO ');
  // On a card there is room for one name: who had it last, or on a player's own page who was on the other end.
  const nameOf = (c) => {
    const who = c.who || [];
    if (who.length < 2) return who.length ? who[0].name : '';
    return !whose ? who[1].name : who[0].id === whose.id ? `TO ${who[1].name}` : `FROM ${who[0].name}`;
  };
  const fit = (words, room) => { let out = words; while (out && measure(out, 1) > room) out = out.slice(0, -1); return out; };
  // What the page says about a player: his career in numbers.
  const CAREER_STATS = { PASSING: ['YDS', 'TD', 'INT', 'PCT'], RUSHING: ['ATT', 'YDS', 'TD', 'AVG'], RECEIVING: ['REC', 'YDS', 'TD', 'AVG'], KICKING: ['FGM', 'PCT', 'LNG', 'XPM'] };
  function whoseStats() {
    const his = window.__brb.bySeason ? window.__brb.bySeason() : null;
    if (!his) return null;
    const { heads, total, rows, title } = his.tables[0], of = (head) => total[heads.indexOf(head)];
    const years = his.facts.find(([what]) => what === 'SEASON'), rating = his.facts.find(([what]) => what === 'RATING');
    return {
      id: his.id, first: his.first, last: his.last, name: his.name, awards: his.awards,
      facts: `SEASONS ${years ? years[1] : rows.length}   GAMES ${of('G')}${rating && rating[1] !== '-' ? `   RATING ${rating[1]}` : ''}`,
      stats: (CAREER_STATS[title] || []).filter((head) => of(head) !== undefined && of(head) !== '-').map((head) => `${of(head)} ${head}`).join('   '),
    };
  }
  function drawClips(g) {
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    button(g, BACK, RED, '<');
    if (clip) {
      const pair = (left, right, y) => { text(g, right, 850, y, 1); text(g, fit(left, 680 - measure(right, 1)), 150, y); };
      const names = namesOf(clip), head = headOf(clip) + leftOf(clip), when = `SEASON ${clip.year} ${whenOf(clip)}`;
      if (whose) { pair(whose.name, whose.stats, 10); pair(clip.big ? head : [clip.label, names].filter(Boolean).join(': '), when, 34); } else { pair(head, when, 10); pair(clip.big ? [clip.label, names].filter(Boolean).join(': ') : names, '', 34); }
      text(g, clip.points && clip.before ? `${clip.before} TO ${clip.score}` : clip.score, 150, 474);
      if (clip.clock) text(g, clip.clock, 150, 500);
      if (whose && clip.big && run) clip.who.forEach((one, i) => text(g, fit(one.name + (clip.who[i + 1] ? ' TO' : ''), 270), 954, 474 + i * 26, 1));      // the lines on top are full
      g.fillStyle = '#000';
      g.fillRect(...SCREEN);
      if (run) {
        if (run.at > 0) button(g, RUN_LESS, RED, '<');
        button(g, RUN_MORE, RED, '>');
        text(g, `${run.at + 1} OF ${run.list.length}`, 540, 488, 0.5);
        return;
      }
      if (clipNote) text(g, clipNote, 500, 240, 0.5);
      else button(g, KEEP_FILE, making ? BLUE : RED, making ? 'SAVING' : 'SAVE VIDEO');
      button(g, THROW_OUT, sure ? RED : BLUE, sure ? 'SURE?' : 'DELETE');
      return;
    }
    text(g, whose ? whose.name : 'HIGHLIGHTS', 480, 19, 0.5, 2);
    if (!clips) { text(g, 'LOADING', 480, 250, 0.5); return; }
    if (!clips.length) {
      (clipNote ? [clipNote] : whose ? ['NO HIGHLIGHTS OF THIS PLAYER.'] : !filmType ? ['THIS BROWSER CAN NOT SAVE HIGHLIGHTS.'] : ['NO HIGHLIGHTS YET.', 'TURN ON REPLAYS, THEN PRESS FAVORITE DURING ONE.', 'EACH CAREER HAS ITS OWN.'])
        .forEach((line, i) => text(g, line, 480, 220 + i * 32, 0.5));
      return;
    }
    const all = seasons(), at = all.indexOf(season);
    if (whose) {
      text(g, whose.facts, 98, 52);
      text(g, fit(whose.stats, 570), 98, 71);
      if (whose.awards.length) drawAwards(g, whose.awards, 98, 87, 670);
    } else {
      text(g, `SEASON ${season}`, 480, 70, 0.5);
      if (at > 0) button(g, SEASON_LESS, RED, '<');
      if (at < all.length - 1) button(g, SEASON_MORE, RED, '>');
    }
    if (ofSeason().length > 1) button(g, PLAY_ALL, RED, 'PLAY ALL');
    ofSeason().slice(clipPage * PER_PAGE, (clipPage + 1) * PER_PAGE).forEach((c, i) => {
      const [x, y, w] = clipAt(i), img = pictures.get(c.id);
      panel(g, clipAt(i));
      g.fillStyle = '#000';
      g.fillRect(x + 6, y + 6, 224, 78);
      if (!img) {
        const picture = new Image();
        pictures.set(c.id, picture);
        picture.onload = () => { if (pageOpen && onClips && !clip) drawPage(); };
        picture.src = c.picture;
      } else if (img.complete && img.naturalWidth) g.drawImage(img, 0, 38, 448, 156, x + 6, y + 6, 224, 78);
      [headOf(c), nameOf(c), whose ? `S${c.year} ${whenOf(c).replace('WEEK ', 'W')}` : whenOf(c), scoreOf(c)].filter(Boolean).forEach((line, k) => text(g, fit(line, w - 4), x + w / 2, y + 89 + k * 19, 0.5));
    });
    if (pages() > 1) {
      text(g, `${clipPage + 1} OF ${pages()}`, 480, 488, 0.5);
      if (clipPage > 0) button(g, PAGE_LESS, RED, '<');
      if (clipPage < pages() - 1) button(g, PAGE_MORE, RED, '>');
    }
  }
  function clickClips(hit) {
    if (clip) {
      if (hit(BACK)) return closeClip();
      if (making) return;
      if (run) { if (hit(RUN_MORE)) step(1); else if (hit(RUN_LESS) && run.at > 0) step(-1); return; }
      if (hit(KEEP_FILE) && reel.src) {
        const c = clip, download = (href) => {
          const link = document.createElement('a');
          link.href = href;
          link.download = `better-bowl-season-${c.year}-${c.practice ? 'practice' : `week-${c.week}`}-${c.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${c.type === 'video/mp4' ? 'mp4' : 'webm'}`;
          link.click();
        };
        if (!(c.rates || []).length) { download(reel.src); return; }
        making = true;
        rightSpeed().then((video) => { const href = URL.createObjectURL(video); download(href); setTimeout(() => URL.revokeObjectURL(href), 60000); }, (e) => { if (clip === c) console.warn('[brb] could not make the video', e); })
          .then(() => { making = false; if (pageOpen && onClips) drawPage(); });
        return;
      }
      if (!hit(THROW_OUT)) { sure = false; return; }
      if (!sure) { sure = true; return; }
      const gone = clip;
      closeClip();
      throwOut(gone.id).then(() => {
        clips = clips.filter((c) => c !== gone);
        if (!seasons().includes(season)) season = seasons().pop() || 1;
        clipPage = Math.min(clipPage, pages() - 1);
        if (pageOpen && onClips) drawPage();
      }, (e) => console.warn('[brb] could not delete the highlight', e));
      return;
    }
    if (hit(BACK)) {
      onClips = false;
      pictures.clear();
      if (whose) { whose = null; pageOpen = false; update(); }
      return;
    }
    if (!clips || !clips.length) return;
    const all = seasons(), at = all.indexOf(season);
    if (whose && (hit(SEASON_LESS) || hit(SEASON_MORE))) return;
    if (hit(SEASON_LESS) && at > 0) { season = all[at - 1]; clipPage = 0; }
    else if (hit(SEASON_MORE) && at < all.length - 1) { season = all[at + 1]; clipPage = 0; }
    else if (hit(PLAY_ALL) && ofSeason().length > 1) playAll();
    else if (hit(PAGE_LESS) && clipPage > 0) clipPage--;
    else if (hit(PAGE_MORE) && clipPage < pages() - 1) clipPage++;
    else {
      const picked = ofSeason().slice(clipPage * PER_PAGE, (clipPage + 1) * PER_PAGE).find((c, i) => hit(clipAt(i)));
      if (picked) openClip(picked);
    }
  }

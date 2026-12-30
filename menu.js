// Made by build.py from src/menu/. Edit those files, not this one.
(function () {
  'use strict';
  if (window.__brb) return;
  const KEY = 'brb.settings';        // the mod's own storage; the game save is never touched
  const BY_TOUCH = matchMedia('(pointer: coarse)').matches;   // the main pointer is a finger. Not so on a laptop with a touch screen
  const FEATURES = [
    BY_TOUCH
      ? ['qbMove', 'MOVE QB', 'MOVE YOUR QB WITH A JOYSTICK, EVEN WHILE AIMING. WITH A RUNNER, PUSH UP OR DOWN TO SIDESTEP AND BACK TO STUTTER STEP.']
      : ['qbMove', 'KEYS QB', 'MOVE YOUR QB WITH WASD OR THE ARROW KEYS, EVEN WHILE AIMING.'],
    ['pocket', 'POCKET', 'YOUR LINE FORMS A POCKET AND HOLDS IT FOR ABOUT 3.5 SECONDS.'],
    ['runBlock', 'RUN BLOCK', 'LINEMEN, TIGHT ENDS AND RECEIVERS OPEN LANES ON RUNS.'],
    ['longThrow', 'LONG PASS', 'THROW UP TO 50 YARDS WITH A 10 ARM. LESS WHEN MOVING BACK OR SIDEWAYS.'],
    ['plays', 'NEW PLAYS', 'NEW FORMATIONS AND ROUTES, EACH ROUTE IN ITS OWN COLOR. TAP A PLAYER WITH A BLUE ROUTE TO HAND OFF.'],
    ['myPlays', 'MY PLAYS', 'DRAW UP TO 3 PLAYS AND CALL EACH ONCE A GAME. UNLOCKED BY A 4 STAR OFFENSE COACH, A 4 STAR QB, AND BOTH AT 5 STARS.'],
    ['legend', 'LEGEND', 'A LEVEL HARDER THAN EXTREME, WITH A DEFENSE THAT LEARNS. TURN THIS ON, THEN PICK LEGEND UNDER DIFFICULTY.'],
    ['weather', 'WEATHER', 'RAIN: SHORTER THROWS AND MORE MISTAKES. SNOW: EVERYONE IS SLOWER. WIND PUSHES PASSES: THE YARDS NEXT TO THE ARROW ARE HOW FAR IT MOVES A 40 YARD THROW. IT ONLY SWITCHES ON YOU WITH DRIVE DIRECTION ON BOTH. STARTS NEXT GAME.'],
    ['badges', 'BADGES', '1 BADGE AT 5 STARS, 2 AT 6, FOR OFFENSE AND KICKERS. PICK THEM ON HIS PAGE. REMOVING ONE COSTS 25 CREDITS. 6 STARS NEEDS A TALENT SPOTTER ON OFFENSE AND TAKES A FEW SEASONS.'],
    ['positions', 'POSITIONS', 'PLAY ONE RB, TE OR WR AT ANOTHER OF THOSE SPOTS. PRESS SWITCH ON THE ROSTER.'],
    ['bonus', 'BONUS', 'EARN DOUBLE ON EXTREME AND TRIPLE ON LEGEND. PICK COACHING CREDITS, XP OR BOTH. NO EXTRA XP PAST 5 STARS.'],
    ['awards', 'AWARDS', 'NO DIVISION TITLE NEEDED FOR OPOY, DPOY AND ROTY. ADDS PRO BOWL, ALL PRO AND MOST IMPROVED, WHICH TAKES A BIG JUMP AND 13+ GAMES.'],
    ['nflOt', 'NFL OT', 'CALL THE COIN TOSS. BOTH TEAMS GET THE BALL, THEN THE NEXT SCORE WINS. SEASON GAMES CAN TIE.'],
    ['clutch', 'CLUTCH', 'MORE CLOSE GAMES COME DOWN TO YOU HAVING THE BALL LATE.'],
  ];
  const REPLAYS = ['OFF', 'DYNAMIC', 'ALL'];
  const REPLAY_INFO = 'DYNAMIC SHOWS ONLY BIG PLAYS. HOLD FOR SLOW MOTION, DRAG TO REWIND, PRESS FAVORITE TO SAVE IT, THEN NEXT TO SPEED THROUGH THE REST.';
  // Each career has its own options and drawn plays. KEY holds the ones a career starts from until you change something in it.
  const SAVES_KEY = 'brb.saves';
  const readStored = (key) => { try { const v = JSON.parse(localStorage.getItem(key)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  let settings = readStored(KEY), career = null, asked = null;
  // Called all the time with the career that is loaded, null for none. Switches once it has heard the same one twice.
  function openCareer(id) {
    if (id !== null && id === asked && id !== career) {
      const own = readStored(SAVES_KEY)[id];
      career = id;
      settings = own && typeof own === 'object' ? own : readStored(KEY);
    }
    asked = id;
  }
  const practice = { active: false, started: false, playing: false, ready: false, mode: 'static', defense: 0, readout: true, thrown: null, blitzers: new Set(), fresh: true, spot: 25, down: 1, togo: 10, stats: null };
  const CLUTCH = ['OFF', 'PLAYOFFS', 'SEASON', 'BOTH'];
  const clutch = () => (CLUTCH[settings.clutch] ? settings.clutch : 0);
  const replays = () => (REPLAYS[settings.replays] ? settings.replays : 0);
  // One button for two options, each kept by its own name.
  const BONUS = ['OFF', 'CC', 'XP', 'BOTH'];
  const bonus = () => (settings.bonus === true ? 1 : 0) + (settings.bonusXp === true ? 2 : 0);
  function nextBonus() { const n = (bonus() + 1) % BONUS.length; settings.bonus = (n & 1) > 0; settings.bonusXp = (n & 2) > 0; }
  window.__brb = { on: (name) => settings[name] === true, replays, clutch, practice };
  // Badges, by player. Kept apart from the game's save and from the settings above.
  // By career, then by player. The list from before ('brb.badges') had every career in one, so a new player could get the badge
  // of an old one with the same number. It is only read, once for each career.
  const BADGES_KEY = 'brb.badges2';
  const oldBadges = readStored('brb.badges'), badgeBooks = readStored(BADGES_KEY);
  const tidy = (c) => (c && typeof c === 'object' && Array.isArray(c.badges) ? { badges: c.badges.filter((b) => typeof b === 'string').map((b) => ({ sticky: 'moss', seal: 'wreck' }[b] || b)).slice(0, 2) } : null);
  for (const career of Object.keys(badgeBooks)) if (!badgeBooks[career] || typeof badgeBooks[career] !== 'object' || Array.isArray(badgeBooks[career])) delete badgeBooks[career];
  for (const book of [oldBadges, ...Object.values(badgeBooks)]) for (const id of Object.keys(book)) { book[id] = tidy(book[id]); if (!book[id]) delete book[id]; }
  window.__brb.oldBadges = () => oldBadges;
  window.__brb.badgeBook = (career) => badgeBooks[career] || null;      // null: not seen since the list is by career
  window.__brb.keepBadgeBook = (career, book) => {
    badgeBooks[career] = book;
    try { localStorage.setItem(BADGES_KEY, JSON.stringify(badgeBooks)); } catch (err) { console.warn('[brb] could not save badges', err); }
  };
  // Ratings above 10, by player: a second copy, because the game cuts them to 10 when it runs without the mod.
  const EXTRA_KEY = 'brb.extras';
  let extras = {};
  try { extras = JSON.parse(localStorage.getItem(EXTRA_KEY)) || {}; } catch (e) { /* start clean */ }
  for (const id of Object.keys(extras)) {
    const e = extras[id];
    if (!e || typeof e !== 'object' || Object.entries(e).some(([key, v]) => !/^(max_)?(skill|speed|strength|stamina)$/.test(key) || ![11, 12].includes(v))) delete extras[id];
  }
  window.__brb.extras = () => extras;
  window.__brb.keepExtras = (team) => {              // [[id, { rating: value }]], everyone on the team
    const was = JSON.stringify(extras);
    for (const [id, over] of team) if (Object.keys(over).length) extras[id] = over; else delete extras[id];
    if (JSON.stringify(extras) !== was) try { localStorage.setItem(EXTRA_KEY, JSON.stringify(extras)); } catch (err) { console.warn('[brb] could not save ratings', err); }
  };
  // Careers seen so far, by the name 28-legend.js makes for one: games played, and who is on the team. Two careers can get the
  // same name. If nobody from before is left and no games were added, it is a new one and gets a name of its own.
  const WHO_KEY = 'brb.who';
  const seen = readStored(WHO_KEY);
  const isSeen = (c) => !!c && typeof c.id === 'string' && Number.isFinite(c.played) && Array.isArray(c.people);
  for (const name of Object.keys(seen)) if (!Array.isArray(seen[name]) || !seen[name].length || !seen[name].every(isSeen)) delete seen[name];
  window.__brb.sameCareer = (name, played, people) => {
    const all = seen[name] || [], last = all[all.length - 1];
    let one = all.filter((c) => c.people.some((p) => people.includes(p))).pop() || (last && played > last.played ? last : null);
    if (practice.active || practice.started) return one ? one.id : name;
    if (!one) { one = { id: last ? `${name}|${all.length + 1}` : name }; seen[name] = [...all, one]; }
    window.__brb.keepPeople(one, played, people);
    return one.id;
  };
  window.__brb.keepPeople = (one, played, people) => {      // one: a career above, or its id
    const c = typeof one === 'string' ? Object.values(seen).flat().find(({ id }) => id === one) : one;
    if (!c || (c.played === played && String(c.people) === String(people))) return;
    Object.assign(c, { played, people });
    try { localStorage.setItem(WHO_KEY, JSON.stringify(seen)); } catch (err) { console.warn('[brb] could not save which career this is', err); }
  };
  // Careers a team file was imported into. Nothing ever takes one off this list.
  const IMPORT_KEY = 'brb.imports';
  const imports = readStored(IMPORT_KEY);
  window.__brb.imported = (id) => imports[id] === true;
  window.__brb.keepImport = (id) => {
    imports[id] = true;
    try { localStorage.setItem(IMPORT_KEY, JSON.stringify(imports)); } catch (err) { console.warn('[brb] could not save the import', err); }
  };
  // Careers with cheats switched on, and how many games each had played. Nothing ever takes one off this list. The list from
  // before careers had names of their own ('brb.cheats') could hold the wrong ones, so it is not used.
  const CHEAT_KEY = 'brb.cheats2';
  let cheaters = {};
  try { cheaters = JSON.parse(localStorage.getItem(CHEAT_KEY)) || {}; } catch (e) { /* start clean */ }
  for (const id of Object.keys(cheaters)) if (!Number.isFinite(cheaters[id])) delete cheaters[id];
  window.__brb.cheaters = () => cheaters;
  window.__brb.keepCheater = (id, games) => {
    cheaters[id] = games;
    try { localStorage.setItem(CHEAT_KEY, JSON.stringify(cheaters)); } catch (err) { console.warn('[brb] could not save cheats', err); }
  };
  // Careers playing on LEGEND, and how many games each had played.
  const LEGEND_KEY = 'brb.legend';
  let legends = {};
  try { legends = JSON.parse(localStorage.getItem(LEGEND_KEY)) || {}; } catch (e) { /* start clean */ }
  for (const id of Object.keys(legends)) if (!Number.isFinite(legends[id])) delete legends[id];
  window.__brb.legends = () => legends;
  window.__brb.keepLegend = (id, games) => {         // games: null takes it off the list
    if (games === null) delete legends[id]; else legends[id] = games;
    try { localStorage.setItem(LEGEND_KEY, JSON.stringify(legends)); } catch (err) { console.warn('[brb] could not save the difficulty', err); }
  };
  // The one player out of position, by career (src/field/45-out-of-position.js): his id, which of the five spots he has and who sits for him. other: from when two could trade places, so not anymore.
  const LINEUP_KEY = 'brb.lineups';
  const lineups = readStored(LINEUP_KEY);
  const isSwitch = (m) => !!m && typeof m.id === 'string' && !m.other && [0, 1, 2, 3, 4].includes(m.at);
  for (const id of Object.keys(lineups)) if (!isSwitch(lineups[id])) delete lineups[id];
  window.__brb.lineups = () => lineups;
  window.__brb.keepLineup = (id, move) => {          // move: null when everyone is back home
    if (move) lineups[id] = move; else delete lineups[id];
    try { localStorage.setItem(LINEUP_KEY, JSON.stringify(lineups)); } catch (err) { console.warn('[brb] could not save the lineup', err); }
  };
  // How hard this season was, by career: its year, and what its easiest game counts for (1, 2 or 3; src/field/36-bonus-credits.js).
  const HARD_KEY = 'brb.hard';
  const hard = readStored(HARD_KEY);
  window.__brb.hard = (id, year) => { const h = hard[id]; return h && h.year === year && [1, 2, 3].includes(h.times) ? h.times : 0; };      // 0: no game yet
  window.__brb.keepHard = (id, year, times) => {
    hard[id] = { year, times };
    try { localStorage.setItem(HARD_KEY, JSON.stringify(hard)); } catch (err) { console.warn('[brb] could not save how hard the season was', err); }
  };
  // Each player's stats by season, by career and then by player. Kept apart, because it is only read when it is needed.
  const SEASONS_KEY = 'brb.seasons';
  const numbers = (list) => Array.isArray(list) && list.every(Number.isFinite);
  const isSeason = (row) => !!row && numbers([row.year, row.age, row.games]) && numbers(row.had) && numbers(row.stats) && (row.levels === undefined || numbers(row.levels));
  let bySeason = null;
  const allSeasons = () => bySeason || (bySeason = readStored(SEASONS_KEY));
  window.__brb.seasons = (id) => {
    const players = allSeasons()[id], out = {};
    if (players && typeof players === 'object') for (const [who, rows] of Object.entries(players)) if (Array.isArray(rows)) out[who] = rows.filter(isSeason);
    return out;
  };
  window.__brb.keepSeasons = (id, players) => {
    allSeasons()[id] = players;
    try { localStorage.setItem(SEASONS_KEY, JSON.stringify(bySeason)); } catch (err) { console.warn('[brb] could not save the stats by season', err); }
  };
  // The talent spotter's work, by player: lent: 6 star potential that goes when he does. raised: who each coach took up to 5.
  // base: his four limits from before, which say what 6 stars takes for him. met: who each coach has already worked with.
  const SPOTTER_KEY = 'brb.spotter';
  const spotter = { lent: {}, raised: {}, base: {}, met: {}, ...readStored(SPOTTER_KEY) };
  for (const part of ['lent', 'raised', 'base', 'met']) if (!spotter[part] || typeof spotter[part] !== 'object') spotter[part] = {};
  for (const part of ['raised', 'met']) for (const id of Object.keys(spotter[part])) if (!Array.isArray(spotter[part][id])) delete spotter[part][id];
  for (const [id, base] of Object.entries(spotter.base)) if (!Array.isArray(base) || base.length !== 4 || !base.every((n) => Number.isInteger(n) && n >= 1 && n <= 10)) delete spotter.base[id];
  window.__brb.spotter = spotter;
  window.__brb.keepSpotter = () => { try { localStorage.setItem(SPOTTER_KEY, JSON.stringify(spotter)); } catch (err) { console.warn('[brb] could not save the talent spotter', err); } };
  // A copy of every career file, made before cheats change one: brb.backup.<the game's name for it>.
  window.__brb.backUp = (first) => {                 // first: keep an older copy if there is one
    try {
      const files = Object.keys(localStorage).filter((name) => /^RetroBowl.*savedata/.test(name));
      for (const name of files) if (!first || localStorage.getItem(`brb.backup.${name}`) === null) localStorage.setItem(`brb.backup.${name}`, localStorage.getItem(name));
      return files.length > 0;
    } catch (err) { console.warn('[brb] could not back up the career, so cheats stay off', err); return false; }
  };
  function save() {
    try {
      if (career === null) localStorage.setItem(KEY, JSON.stringify(settings));
      else localStorage.setItem(SAVES_KEY, JSON.stringify({ ...readStored(SAVES_KEY), [career]: settings }));
    } catch (err) { console.warn('[brb] could not save settings', err); }
  }
  // Nothing from a practice reaches the career. The game saves with localStorage[name] = text, so
  // from the moment practice starts until the page reloads it gets a copy that drops its writes.
  function lockSave() {
    const real = window.localStorage, mine = (name) => /^RetroBowl/.test(String(name));
    const locked = new Proxy(real, {
      get(store, name) {
        if (name === 'setItem') return (key, value) => { if (!mine(key)) store.setItem(key, value); };
        if (name === 'removeItem') return (key) => { if (!mine(key)) store.removeItem(key); };
        if (name === 'clear') return () => {};
        const value = store[name];
        return typeof value === 'function' ? value.bind(store) : value;
      },
      set(store, name, value) { if (!mine(name)) store.setItem(name, value); return true; },
      deleteProperty(store, name) { if (!mine(name)) store.removeItem(name); return true; },
      defineProperty() { return false; },
    });
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => locked });
    return window.localStorage === locked;
  }
  // How the game draws sprites, for the parts of the mod that change how players look. null if not found.
  let sprites = null, warnedSprites = false;
  window.__brb.sprites = () => {
    if (sprites) return sprites;
    try {
      const fns = [];
      for (const k of Object.keys(window)) {
        let fn;
        try { fn = window[k]; } catch (e) { continue; }
        if (typeof fn === 'function' && (fn.length === 10 || fn.length === 13)) fns.push([k, fn.length, Function.prototype.toString.call(fn)]);
      }
      // Ads and other scripts on the page can have a function that looks like one of these, so take the pair that fits.
      let draw, part, partSource, table, find;
      for (const [name, n, s] of fns) {
        if (n !== 10 || !/min\(1(\.0)?,/.test(s) || !/~~\w+\.\w+/.test(s)) continue;
        const m = /= (\w+)\.(\w+)\(\w+\)/.exec(s);
        const other = m && window[m[1]] && typeof window[m[1]][m[2]] === 'function' && fns.find(([, k, t]) => k === 13 && t.includes(`${m[1]}.${m[2]}(`) && /~~\w+\.\w+/.test(t));
        if (other) { draw = name; [, table, find] = m; [part, , partSource] = other; break; }
      }
      if (typeof window.gml_Script_s_qb_run === 'function') {                         // builds that keep the real names
        draw = 'draw_sprite_ext'; part = 'draw_sprite_part_ext';
        partSource = Function.prototype.toString.call(window[part]);
        [, table, find] = /=\s*(\w+)\.(\w+)\(\w+\)/.exec(partSource);
      }
      const [, inner, frames] = /(\w+)\(\s*\w+\.(\w+)\[/.exec(partSource);
      const cut = Function.prototype.toString.call(window[inner]);
      const image = (/\.(\w+)\.complete/.exec(cut) || /if\s*\(!\w+\.(\w+)\)/.exec(cut))[1];
      const [offX, offY] = [...cut.matchAll(/<\s*\w+\.(\w+)\)/g)].map((m) => m[1]);
      const [w, h] = [...cut.matchAll(/>\s*\(?\s*\w+\.(\w+)\s*-/g)].map((m) => m[1]);
      const get = (id) => window[table][find](id);
      let origin = null, white = null;
      const findOrigin = (s) => {
        for (const k in s) {
          const m = typeof s[k] === 'function' && new RegExp(`this\\.${frames}\\[\\w+\\],\\s*this\\.(\\w+),\\s*this\\.(\\w+),`).exec(Function.prototype.toString.call(s[k]));
          if (m) return [m[1], m[2]];
        }
        return null;
      };
      const sheets = new Map();                      // art image -> a copy that is quick to read from
      const frameOf = (id, n) => { const all = get(id)[frames]; return all[((Math.floor(n) % all.length) + all.length) % all.length]; };
      sprites = {
        draw,                                        // name of (self, sprite, frame, x, y, xscale, yscale, angle, colour, alpha)
        pixels(id, n) {                              // one frame's pixels, and where they sit in the sprite
          const f = frameOf(id, n), art = f[image];
          if (!sheets.has(art)) {
            if (art.complete === false) return { x: 0, y: 0, w: 0, h: 0, data: [] };   // still loading
            const c = document.createElement('canvas');
            c.width = art.naturalWidth || art.width;
            c.height = art.naturalHeight || art.height;
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(art, 0, 0);
            sheets.set(art, g);
          }
          return { x: f[offX], y: f[offY], w: f[w], h: f[h], data: sheets.get(art).getImageData(f.x, f.y, f[w], f[h]).data };
        },
        height: (id) => get(id).height,
        size: (id) => { const s = get(id); return [s.width, s.height]; },
        count: (id) => get(id)[frames].length,
        // A plain rectangle of one colour, made from a pixel of any sprite that has a white one.
        fill(self, x, y, w, h, colour, alpha) {
          if (!white) {
            for (let id = 0; id < 400 && !white; id++) {
              let p; try { p = get(id)[frames].length === 11 ? this.pixels(id, 10) : null; } catch (e) { continue; }
              if (p) for (let i = 0; i < p.data.length && !white; i += 4) if (p.data[i] > 250 && p.data[i + 1] > 250 && p.data[i + 2] > 250 && p.data[i + 3] > 250) white = [id, 10, p.x + i / 4 % p.w, p.y + Math.floor(i / 4 / p.w)];
            }
            if (!white) return;
          }
          window[part](self, white[0], white[1], white[2], white[3], 1, 1, x, y, w, h, colour, alpha);
        },
        feet: (id) => { const s = get(id); if (!origin) origin = findOrigin(s); return s.height - s[origin[1]]; },   // rows from the point it is drawn at to its bottom
        // One pixel of a sprite, stretched over a w by h block at x, y. It keeps the pixel's team colour.
        block(self, id, n, left, top, x, y, w, h, alpha) {
          window[part](self, id, Math.floor(n), left, top, 1, 1, x, y, w, h, 0xffffff, alpha);
        },
        // Draws part of a sprite where that part would be if the whole were drawn at x, y.
        // grow: how much larger to draw it, as a share, around the same middle.
        part(self, id, n, left, top, width, height, x, y, sx, sy, alpha, grow = 0) {
          const s = get(id);
          if (!origin) origin = findOrigin(s);
          const wide = width === null ? s.width : width;
          window[part](self, id, Math.floor(n), left, top, wide, height,
            x + (left - s[origin[0]] - wide * grow / 2) * sx, y + (top - s[origin[1]] - height * grow / 2) * sy,
            sx * (1 + grow), sy * (1 + grow), 0xffffff, alpha);
        },
      };
    } catch (e) { if (!warnedSprites) console.warn('[brb] sprite drawing not found', e); warnedSprites = true; }
    return sprites;
  };
  const yardLine = () => (practice.spot === 50 ? '50' : practice.spot < 50 ? `OWN ${practice.spot}` : `OPP ${100 - practice.spot}`);
  // fresh: the next play starts from the chosen spot. Otherwise a dynamic drive carries on.
  const loop = (n, max) => (n - 1 + max) % max + 1;      // 1 to max, wrapping around at both ends
  const MODES = ['static', 'dynamic', 'kicking'];
  const FARTHEST = 15;                                   // the yard line of a 99 yard field goal: about as far as a maxed out leg with BIG LEG gets
  const PLAYS = ['PLAYS', () => practice.mode.toUpperCase(), (d) => {
    practice.mode = MODES[(MODES.indexOf(practice.mode) + d + 3) % 3];
    if (practice.mode === 'kicking') practice.spot = Math.max(practice.spot, 45);   // starts at 69 yards at most: only the best legs get farther
    practice.fresh = true;
  }];
  const DEFENSE = ['DEFENSE', () => ['NORMAL', 'NONE', '7 ON 7'][practice.defense], (d) => { practice.defense = (practice.defense + d + 3) % 3; }];
  const YARDS = ['YARD LINE', yardLine, (d) => {
    practice.spot = loop(practice.spot / 5 + d, 19) * 5;
    practice.togo = Math.min(practice.togo, 100 - practice.spot);
    practice.fresh = true;
  }];
  const READOUT = ['THROW YDS', () => (practice.readout ? 'ON' : 'OFF'), () => { practice.readout = !practice.readout; }];
  const DOWN = ['DOWN', () => String(practice.down), (d) => { practice.down = loop(practice.down + d, 4); practice.fresh = true; }];
  const TOGO = ['TO GO', () => String(practice.togo), (d) => { practice.togo = loop(practice.togo + d, 100 - practice.spot); practice.fresh = true; }];
  // Kicks go from 19 yards out to 99. The game adds the end zone and the hold: 114 minus the yard line.
  const KICK = ['DISTANCE', () => `${114 - practice.spot} YDS`, (d) => { practice.spot = FARTHEST - 5 + loop((practice.spot - FARTHEST) / 5 + 1 - d, (95 - FARTHEST) / 5 + 1) * 5; practice.fresh = true; }];
  const STEPS = { static: [PLAYS, DEFENSE, YARDS, READOUT], dynamic: [PLAYS, DEFENSE, YARDS, READOUT, DOWN, TOGO], kicking: [PLAYS, KICK] };
  const steps = () => STEPS[practice.mode];

  // Everything that is only for one site goes here.
  const ON_RETROBOWL_ORG = /(^|\.)retrobowl\.org$/.test(location.hostname);
  // retrobowl.org: pin the game to the top of the window, above the page's ad bars, so no scrolling.
  if (ON_RETROBOWL_ORG) {
    const style = document.createElement('style');
    style.textContent = '#gm4html5_div_id{position:fixed!important;top:0!important;left:0!important;width:100vw!important;'
      + 'height:100vh!important;margin:0!important;padding:0!important;background:#000;z-index:2147483000}'
      + 'ins.adsbygoogle[data-anchor-status],ins.adsbygoogle[data-side-rail-status]{display:none!important}'
      + 'html,body{overflow:hidden!important;padding:0!important;margin:0!important}';
    document.head.append(style);
    scrollTo(0, 0);
  }
  function hideAds() {
    if (!ON_RETROBOWL_ORG) return;
    document.querySelectorAll('ins.adsbygoogle[data-anchor-status],ins.adsbygoogle[data-side-rail-status]')
      .forEach((ad) => ad.style.setProperty('display', 'none', 'important'));   // the ads' inline styles beat a stylesheet
  }

  // ----- pixel art: a 5x7 font, so the mod's screens look like the game's -------------
  const GLYPHS = {
    A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f',
    F: '1f10101e101010', G: '0e11101713110f', H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c',
    K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11191513111111', O: '0e11111111110e',
    P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404',
    U: '1111111111110e', V: '11111111110a04', W: '11111115151b11', X: '11110a040a1111', Y: '11110a04040404',
    Z: '1f01020408101f', i: '04000c0404040e', ',': '00000000000408',
    0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202',
    5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c',
    '+': '0004041f040400', '<': '02040810080402', '>': '08040201020408', '*': '04041f0e0a1100', '.': '00000000000404', ':': '00040000000400', '-': '0000001f000000',
  };
  const BLUE = '#2c68ff', WHITE = '#fff', RED = '#d61f26', NAVY = '#26317a', SHADOW = '#2a2a3a';
  const textWidth = (text, scale) => (text.length * 6 - 1) * scale;
  function write(g, text, x, y, scale, color) {
    g.fillStyle = color;
    for (const ch of text) {
      const rows = GLYPHS[ch];
      if (rows) {
        for (let r = 0; r < 7; r++) {
          const bits = parseInt(rows.substr(r * 2, 2), 16);
          for (let c = 0; c < 5; c++) if (bits & (16 >> c)) g.fillRect(x + c * scale, y + r * scale, scale, scale);
        }
      }
      x += 6 * scale;
    }
  }
  function box(g, x, y, w, h, fill, label) {
    const shape = (color, dx, dy, i) => {             // a rectangle with its corner pixels cut off
      g.fillStyle = color;
      g.fillRect(x + dx + i + 1, y + dy + i, w - 2 * i - 2, h - 2 * i);
      g.fillRect(x + dx + i, y + dy + i + 1, w - 2 * i, h - 2 * i - 2);
    };
    shape(SHADOW, -2, 2, 0);
    shape(WHITE, 0, 0, 0);
    shape(fill, 0, 0, 2);
    if (label) write(g, label, Math.round(x + (w - textWidth(label, 1)) / 2), Math.round(y + (h - 7) / 2), 1, WHITE);
  }
  function surface(w, h, css) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.style.cssText = 'position:fixed;z-index:2147483647;display:none;image-rendering:pixelated;touch-action:none;' + css;
    document.body.append(c);
    return c;
  }

  // The game's font and star art, read at run time from the game this page already loaded.
  // Nothing of the game's is shipped with the mod. Until it arrives, the mod's own font is used.
  const art = { fonts: {}, stars: null, credit: null };
  async function loadArt(redraw) {
    try {
      const script = document.querySelector('script[src*="RetroBowl.js"]');
      const src = await (await fetch(script.src)).text();
      const entries = [...src.matchAll(/\{\s*x:\s*(\d+),\s*y:\s*(\d+),((?:\s*\w+:\s*\d+,){8})\s*\w+:\s*(\d+),?\s*\}/g)]
        .map((m) => ({ x: +m[1], y: +m[2], size: m[3].match(/\d+(?=,)/g).map(Number), page: +m[4] }));
      const names = JSON.parse(src.match(/\[\s*"RetroBowl_texture_0\.png"[^\]]*?"\s*(?=,?\s*\])/)[0] + ']');
      const images = {};
      const image = (n) => images[n] || (images[n] = new Promise((done, fail) => {
        const img = new Image();
        img.onload = () => done(img);
        img.onerror = fail;
        img.src = new URL(names[n], script.src).href;
      }));
      const glyph = /\w+:\s*(\d+),\s*\w+:\s*"(?:\\.|[^"\\])*",\s*x:\s*(\d+),\s*y:\s*(\d+),\s*\w+:\s*(\d+),\s*\w+:\s*(\d+),\s*shift:\s*(\d+),\s*offset:\s*(-?\d+)/g;
      for (const name of ['fnt_tecmo', 'fnt_tecmo_small']) {
        const from = src.indexOf(`"${name}"`), to = src.indexOf('"fnt_', from + name.length + 2);
        const block = src.slice(from, to > 0 ? to : from + 60000);
        const sheet = entries[+block.match(/(\d+),\s*scaleX/)[1]];
        const font = { img: await image(sheet.page), sheet, glyphs: {}, top: 0 };
        for (const m of block.matchAll(glyph)) {
          font.glyphs[String.fromCharCode(+m[1])] = { x: +m[2], y: +m[3], w: +m[4], h: +m[5], shift: +m[6], offset: +m[7] };
        }
        // How far down its cell a capital starts, so text can be placed by the top of its letters.
        const H = font.glyphs.H, c = surface(H.w, H.h, ''), g = c.getContext('2d');
        g.drawImage(font.img, sheet.x + H.x, sheet.y + H.y, H.w, H.h, 0, 0, H.w, H.h);
        const alpha = g.getImageData(0, 0, H.w, H.h).data;
        font.top = Math.max(0, Math.floor(alpha.findIndex((v, i) => i % 4 === 3 && v > 0) / 4 / H.w));
        c.remove();
        art.fonts[name] = font;
      }
      for (const [name, sprite] of [['stars', '"spr_star"'], ['credit', '"spr_credit"']]) {
        const at = src.indexOf(sprite), frame = entries[+src.slice(at, at + 600).match(/\[\s*(\d+)/)[1]];
        art[name] = { img: await image(frame.page), frame };
      }
      redraw();
    } catch (e) { console.warn('[brb] could not read the game art, using the plain font', e); }
  }

  const scratch = document.createElement('canvas');
  function tinted(img, sx, sy, w, h, color) {
    scratch.width = w;
    scratch.height = h;
    const g = scratch.getContext('2d');
    g.drawImage(img, sx, sy, w, h, 0, 0, w, h);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    return scratch;
  }
  // Like the game: titles in one font, everything smaller in its little brother, both with doubled pixels.
  const fontFor = (scale) => (scale === 1 ? [art.fonts.fnt_tecmo_small, 2] : [art.fonts.fnt_tecmo, scale]);
  const measure = (str, scale) => {
    const [font, size] = fontFor(scale);
    return font ? size * [...str].reduce((n, ch) => n + (font.glyphs[ch] ? font.glyphs[ch].shift : 0), 0) : textWidth(str, 2 * scale);
  };
  // Draw text with the top of its capitals at y. align: 0 from x, 0.5 centred on x, 1 ending at x.
  function text(g, str, x, y, align = 0, scale = 1, color = WHITE) {
    let pen = Math.round(x - measure(str, scale) * align);
    const [font, size] = fontFor(scale);
    if (!font) return write(g, str, pen, y, 2 * scale, color);
    for (const ch of str) {
      const c = font.glyphs[ch];
      if (!c) continue;
      const [img, sx, sy] = color === WHITE ? [font.img, font.sheet.x + c.x, font.sheet.y + c.y]
        : [tinted(font.img, font.sheet.x + c.x, font.sheet.y + c.y, c.w, c.h, color), 0, 0];
      g.imageSmoothingEnabled = false;
      if (ch !== ' ') g.drawImage(img, sx, sy, c.w, c.h,
        pen + c.offset * size, y - font.top * size, c.w * size, c.h * size);
      pen += c.shift * size;
    }
  }
  // Text with the game's coaching credit in it, wherever there is a $. Without the game's art it says CC.
  function creditText(g, str, x, y, align = 0, color = WHITE) {
    const parts = str.split('$'), coin = art.credit, wide = coin ? coin.frame.size[0] * 2 + 6 : measure('CC', 1);
    let pen = Math.round(x - (parts.reduce((sum, part) => sum + measure(part, 1), 0) + wide * (parts.length - 1)) * align);
    parts.forEach((part, i) => {
      text(g, part, pen, y, 0, 1, color);
      pen += measure(part, 1);
      if (i === parts.length - 1) return;
      if (coin) { const { x: sx, y: sy, size: [w, h] } = coin.frame; g.imageSmoothingEnabled = false; g.drawImage(coin.img, sx, sy, w, h, pen + 2, y - 2, w * 2, h * 2); } else text(g, 'CC', pen, y, 0, 1, color);
      pen += wide;
    });
  }
  // The game's button, to the pixel (one of its pixels is 2 here): a white outline with stepped corners, and the same
  // shape in dark gray behind it, a little down and to the left. Its usual size is 148 by 68.
  function stepped(g, color, x, y, w, h, cut) {          // cut: how much is off each corner
    g.fillStyle = color;
    for (let i = 0; i <= cut; i += 2) g.fillRect(x + cut - i, y + i, w - 2 * (cut - i), h - 2 * i);
  }
  function button(g, [x, y, w, h], fill, label) {
    stepped(g, '#363636', x, y + 6, w - 2, h - 6, 4);
    stepped(g, WHITE, x + 4, y, w - 4, h - 4, 4);
    stepped(g, fill, x + 8, y + 4, w - 12, h - 12, 2);
    if (label) text(g, label, x + w / 2 + 2, y + 2 * Math.ceil((h - 18) / 4), 0.5);
  }
  // The game's little i. It has no shadow.
  function infoButton(g, [x, y]) {
    stepped(g, WHITE, x, y, 32, 32, 4);
    stepped(g, BLUE, x + 4, y + 4, 24, 24, 2);
    g.fillStyle = WHITE;
    for (const [dx, dy, w, h] of [[14, 8, 4, 4], [12, 14, 6, 2], [14, 16, 4, 8]]) g.fillRect(x + dx, y + dy, w, h);
  }

  // Small pictures drawn by hand, one letter per pixel: one for each badge, and the star of a LEGEND team.
  const PAINT = {
    W: '#ffffff', K: '#14141c', R: '#d61f26', D: '#8f1218', Y: '#ffe14d', O: '#f58a1f', B: '#a0561f', b: '#6b3512', S: '#e3a878', s: '#b87a4c',
    G: '#4be36a', L: '#a8e4ff', l: '#4fa8e8', N: '#1d2f7a', C: '#c3c8d4', c: '#767d8c',
  };
  const BADGE_ART = {
    run: [                      // a shoe with a wing
      '................', '..KKK...........', '.KWWWKKK........', '..KKWWWWKK......', '.KWWKKWWWKKKK...', '..KKWWKWWKRRKK..', '...KKKKKKRRRRK..', '.....KRRRRRWRK..',
      'l.l..KRRRRWRRRKK', '.....KRRRWRRRRRK', 'l..l.KRRRRRRRRRK', '.....KDDDDDDDDDK', 'l.l..KWWWWWWWWWK', '......KKKKKKKKK.', '................', '................'],
    dime: [                     // a bullseye with a ball in it
      '.....KKKKKK.....', '...KKRRRRRRKK...', '..KRRRRRRRRRRK..', '.KRRRWWWWWWRRRK.', '.KRRWWWWWWWWRRK.', 'KRRWWWRRRRWWWRRK', 'KRRWWRRRRKKKKRRK', 'KRRWWRRRKBBBBKRK',
      'KRRWWRRKBBWWBKRK', 'KRRWWRKBWWBBBKRK', 'KRRWWWKBBBBBKRRK', '.KRRWWWKKKKKRRK.', '.KRRRWWWWWWRRRK.', '..KRRRRRRRRRRK..', '...KKRRRRRRKK...', '.....KKKKKK.....'],
    escape: [                   // a ghost: nothing to grab
      '................', '.....KKKKKK.....', '...KKWWWWWWKK...', '..KWWWWWWWWWWK..', '..KWWWWWWWWWWK..', '.KWWKKWWWWKKWWK.', '.KWWKKWWWWKKWWK.', '.KWWKKWWWWKKWWK.',
      '.KWWWWWWWWWWWWK.', '.KWWWWWKKWWWWWK.', '.KWWWWWKKWWWWCK.', '.KWWWWWWWWWWWCK.', '.KWWWWWWWWWWCCK.', '.KWWKCWWKCWWCCK.', '.KWK.KCK.KCK.KK.', '..K...K...K.....'],
    truck: [                    // a truck coming at you
      '................', '...KKKKKKKKKK...', '..KRRRRRRRRRRK..', '..KRLLLLLLLLRK..', '..KRLWLLLLLLRK..', '..KRLLWLLLLLRK..', '.KKRRRRRRRRRRKK.', 'KRRRRRRRRRRRRRRK',
      'KRYYRKKKKKKRYYRK', 'KRYYRKCCCCKRYYRK', 'KRRRRKKKKKKRRRRK', 'KDDDDKCCCCKDDDDK', 'KCCCCCCCCCCCCCCK', 'KKKKKKKKKKKKKKKK', '.KccK......KccK.', '.KKKK......KKKK.'],
    burst: [                    // lightning
      '.........KKKKK..', '........KYYYK...', '.......KYYYK....', '......KYYYK.....', '.....KYYYK......', '....KYYYKKKKK...', '...KYYYYYYYYK...', '...KKKKKYYYK....',
      '......KYYYK.....', '.....KYYYK......', '.....KYYK.......', '....KOYK........', '....KOK.........', '...KOK..........', '...KK...........', '................'],
    grip: [                     // a ball under lock
      '.....KKKKKK.....', '....KCCCCCCK....', '...KCCKKKKCCK...', '...KCK....KCK...', '...KCK....KCK...', '...KCK....KCK...', '.KKKKKKKKKKKKKK.', '.KBBBBBBBBBBBBK.',
      '.KBWBBBBBBBBWBK.', '.KBWBBKKKKBBWBK.', '.KBWBBKYYKBBWBK.', '.KBWBBBKKBBBWBK.', '.KBWBBBKKBBBWBK.', '.KbbbbbbbbbbbbK.', '.KKKKKKKKKKKKKK.', '................'],
    deep: [                     // a rocket
      '..........KKKKK.', '........KKWWWRK.', '.......KWWWWRRK.', '......KWWWWWWK..', '.....KWWKKWWWK..', '...KKWWKLLKWWK..', '..KRKWWKLLKWK...', '.KRRKWWWKKWWK...',
      '.KRRKWWWWWWK....', '.KKKKKWWWWK.....', '...KOYKKKKRK....', '..KOYYOKKRRK....', '.KOYYOK.KRRK....', '.KOYOK..KKK.....', '.KOKK...........', '.KK.............'],
    wreck: [                    // a wrecking ball and the bricks it hit
      '............KcK.', '...........KcK..', '..........KcK...', '.........KcK....', '....KKKKKKK.....', '..KKccccccKK....', '.KccWWccccccK...', '.KcWWcccccccK.R.',
      'KccWccccccccCKRR', 'KcccccccccccCKDR', 'KccccccccccCCKR.', 'KccccccccccCCK..', '.KccccccccCCK.RD', '.KCccccccCCCKRRR', '..KKCCCCCCKK.DR.', '....KKKKKK......'],
    onehand: [                  // one glove around the ball
      '....KK.KK.KK....', '...KRRKRRKRRK...', '...KRRKRRKRRKK..', '...KRRKRRKRRKRK.', '...KRRKRRKRRKRK.', '.KKKKKKKKKKKKRK.', 'KBBBBWBBWBBBBKK.', 'KBBWWWWWWWWBBBK.',
      'KBBBBWBBWBBBBK..', '.KKKKKKKKKKKKK..', 'KRRKRRRRRRRRRK..', '.KRRRRRRRRRRRK..', '..KKRRRRRRRRK...', '....KRRRRRRK....', '....KWWWWWWK....', '....KKKKKKKK....'],
    moss: [                     // the ball taken off the top of a helmet
      '.....KKKKKK.....', '...KKBBWBBBKK...', '..KBBWWWWWWBBK..', '...KKBBWBBBKK...', '.KK..KKKKKK..KK.', 'KRRK........KRRK', 'KRRRK.KKKK.KRRRK', '.KRRKKCCCCKKRRK.',
      '..KKKCCCCCCKKK..', '...KCCCCCCCCK...', '...KCCCWCCCKKKK.', '...KCCCCCCK...K.', '...KccCCCCKKKKK.', '....KcccCCK...K.', '.....KKKKKKKKK..', '................'],
    wall: [                     // bricks
      '................', 'KKKKKKKKKKKKKKKK', 'KRRRRKRRRRRRKRRK', 'KRRRDKRRRRRDKRDK', 'KDDDDKDDDDDDKDDK', 'KKKKKKKKKKKKKKKK', 'KRRKRRRRRRKRRRRK', 'KRDKRRRRRDKRRRDK',
      'KDDKDDDDDDKDDDDK', 'KKKKKKKKKKKKKKKK', 'KRRRRKRRRRRRKRRK', 'KRRRDKRRRRRDKRDK', 'KDDDDKDDDDDDKDDK', 'KKKKKKKKKKKKKKKK', '................', '................'],
    grader: [                   // a bulldozer
      '................', '.....KKKKKK.....', '.....KYYYYK.....', '.....KLLLYK.....', '.....KLLLYK..KK.', '..KKKKLLLYKKKCK.', '.KYYYYYYYYYYKCCK', '.KYYYYYYYYYYKKCK',
      '.KOOOOOOOOOOKKCK', '.KKKKKKKKKKKKKCK', 'KcCKcCKcCKcCKKCK', 'KcKcKKcKcKKcKKCK', 'KcCKcCKcCKcCKCCK', '.KKKKKKKKKKKKKK.', '.B.BB.B..B.BB.B.', '................'],
    pancake: [                  // a stack with butter
      '................', '......KKKK......', '...KKKYYYYKKK...', '..KOOOYYYYOOOK..', '.KOOOOOYYOOOOOK.', '.KbOOOOOOOOObbK.', '.KKbbbbbbbbbKKK.', '.KOKKKKKKKKKOOK.',
      '.KbOOOOOOOOObbK.', '.KKbbbbbbbbbKKK.', '.KOKKKKKKKKKOOK.', '.KbOOOOOOOOObbK.', 'KKKbbbbbbbbbKKKK', 'KWWKKKKKKKKKWWWK', '.KCCCCCCCCCCCCK.', '..KKKKKKKKKKKK..'],
    bigleg: [                   // a boot and the ball it hit
      '..KKKK..........', '.KWWWWK.........', '.KWRRWK.........', '.KWWWWK.........', '.KWRRWK.........', '.KWWWWK...KKKK..', '.KKKKKK..KBBBBK.', '.KNNNNKKKKBWWBBK',
      '.KNNNNNNNKBBWWBK', '.KNNNWNWNNKBBBBK', '.KNNNNNNNNNKKKK.', '.KKKKKKKKKKK....', '.K.KK.K.KK.K..Y.', '............Y...', '..............Y.', '................'],
    onside: [                   // a ball taking a big hop
      '...........KKK..', '.........KKBBBK.', '........KBWBBBK.', '.......KBBWWBBK.', '.....W.KBBBWWK..', '....W..KBBBBK...', '........KKKK....', '...W............',
      '..............W.', '..W.............', '.......W........', '.W...W...W......', '....W.....W.....', 'WW.W.......W....', 'GGGGGGGGGGGGGGGG', 'GGGGGGGGGGGGGGGG'],
    ice: [                      // a snowflake
      '.......LL.......', '....L..LL..L....', '.....L.LL.L.....', '..L...LLLL...L..', '..LL...LL...LL..', '...LLL.LL.LLL...', '.LL..LLLLLL..LL.', '...LLLLWWLLLL...',
      '...LLLLWWLLLL...', '.LL..LLLLLL..LL.', '...LLL.LL.LLL...', '..LL...LL...LL..', '..L...LLLL...L..', '.....L.LL.L.....', '....L..LL..L....', '.......LL.......'],
  };
  // The awards under BY SEASON, 12 by 12. The game has its own picture of the first six: these are for when it is not found.
  const AWARD_ART = {
    rings: [                    // a championship ring
      '....KKKK....', '...KLWLLK...', '...KLLLlK...', '..KKKllKKK..', '.KYYYKKYYYK.', '.KYYKKKKYYK.',
      'KYYK....KYYK', 'KYYK....KYYK', 'KYYK....KYOK', '.KYYKKKKYOK.', '.KYYYYYYOOK.', '..KKKKKKKK..'],
    mvp: [                      // a gold cup
      '.KKKKKKKKKK.', 'KYKYYWYYYKYK', 'KYKYWYYYOKYK', 'KYKYWYYYOKYK', '.KKYYYYYOKK.', '..KYYYYOOK..',
      '...KYYOOK...', '....KYOK....', '....KYOK....', '...KYYOOK...', '..KYYYOOOK..', '..KKKKKKKK..'],
    opoy: [                     // a football
      '......KKKKK.', '....KKBBBWK.', '...KBBBBWWK.', '..KBBBWBBBK.', '.KBBBWBWBBK.', '.KBBWBWBBBK.',
      '.KBBBWBBBK..', '.KBBWBBBBK..', '.KWWBBBBK...', '.KWBBBKK....', '.KKKKK......', '............'],
    dpoy: [                     // a shield
      'KKKKKKKKKKKK', 'KWWWWWWWWWWK', 'KWRRRRNNNNWK', 'KWRRRRNNNNWK', 'KWRRRRNNNNWK', 'KWRRRRNNNNWK',
      'KWWRRRNNNWWK', '.KWRRRNNNWK.', '.KWWRRNNWWK.', '..KWWRNWWK..', '...KKWWKK...', '.....KK.....'],
    roty: [                     // a sprout
      '............', '.KKK....KKK.', 'KGGGK..KGGGK', 'KGGGGKKGGGGK', '.KGGGKKGGGK.', '..KKKGGKKK..',
      '....KGGK....', '....KGGK....', '..KKKGGKKK..', '.KBBBBBBBBK.', '.KbbbbbbbbK.', '..KKKKKKKK..'],
    rbmvp: [                    // the silver ball of the big game
      '.....KKKK...', '...KKCCCWK..', '..KCCCCWCK..', '..KCCCWCCK..', '..KCCCCKK...', '...KKKCK....',
      '....KCCK....', '....KCcK....', '...KCCcK....', '...KCCccK...', '..KCCCcccK..', '..KKKKKKKK..'],
    pro_bowl: [                 // a blue star
      '.....KK.....', '....KLlK....', '....KLlK....', 'KKKKLLllKKKK', 'KLLLLLlllllK', '.KLLLLllllK.',
      '..KLLLlllK..', '..KLLLlllK..', '.KLLLLllllK.', '.KLLKKKKllK.', 'KLKK....KKlK', 'KK........KK'],
    all_pro: [                  // first team: a gold medal
      '.KRRK..KRRK.', '.KRRK..KRRK.', '..KRRKKRRK..', '...KKKKKK...', '..KYYYYYYK..', '.KYYYKKYYYK.',
      '.KYYKKKYYYK.', '.KYYYKKYYOK.', '.KYYYKKYYOK.', '.KYYKKKKYOK.', '..KYYYYOOK..', '...KKKKKK...'],
    all_pro2: [                 // second team: a silver one
      '.KNNK..KNNK.', '.KNNK..KNNK.', '..KNNKKNNK..', '...KKKKKK...', '..KCCCCCCK..', '.KCCKKKCCCK.',
      '.KCCCCKKCCK.', '.KCCCKKCCcK.', '.KCCKKCCCcK.', '.KCCKKKKCcK.', '..KCCCCccK..', '...KKKKKK...'],
    mip: [                      // an arrow going up
      '.....KK.....', '....KGGK....', '...KGGGGK...', '..KGGGGGGK..', '.KGGGGGGGGK.', 'KGGGGGGGGGGK',
      'KKKKGGGGKKKK', '...KGGGGK...', '...KGGGGK...', '...KGGGGK...', '...KGGGGK...', '...KKKKKK...'],
  };
  function drawIcon(g, rows, x, y, size) {
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (PAINT[row[c]]) { g.fillStyle = PAINT[row[c]]; g.fillRect(x + c * size, y + r * size, size, size); }
    });
  }
  // The game's own ring and medals. Their numbers differ from site to site, so look for the first sprite of 7 by 12 with a
  // picture for each medal, and the ring that comes after it.
  const MEDALS = ['roty', 'mvp', 'opoy', 'dpoy', 'rbmvp'], awardPictures = {};
  let awardSprites = null;
  function gameAward(key) {
    const S = window.__brb.sprites(), medal = MEDALS.indexOf(key);
    if (!S || (medal < 0 && key !== 'rings')) return null;
    if (awardPictures[key]) return awardPictures[key];
    try {
      if (!awardSprites) {
        const find = (from, w, h, n) => { for (let id = from; id < 1000; id++) { let size; try { size = S.size(id); } catch (e) { continue; } if (size[0] === w && size[1] === h && S.count(id) === n) return id; } return -1; };
        const medals = find(0, 7, 12, MEDALS.length);
        awardSprites = { medals, ring: medals < 0 ? -1 : find(medals, 11, 11, 1) };
      }
      const id = medal < 0 ? awardSprites.ring : awardSprites.medals;
      const p = id < 0 ? null : S.pixels(id, Math.max(0, medal));
      if (!p || !p.w) return null;
      const picture = document.createElement('canvas');
      [picture.width, picture.height] = S.size(id);
      picture.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.data), p.w, p.h), p.x, p.y);
      return awardPictures[key] = picture;
    } catch (e) { awardSprites = { medals: -1, ring: -1 }; console.warn('[brb] the game\'s award pictures not found', e); return null; }
  }
  // An award at twice its size, and how much room it takes.
  function drawAward(g, key, x, y) {
    const picture = gameAward(key);
    if (picture) g.drawImage(picture, x, y, picture.width * 2, picture.height * 2);
    else drawIcon(g, AWARD_ART[key], x, y, 2);
  }
  const awardWide = (key) => (gameAward(key) || { width: 12 }).width * 2 + 5;
  // The same pictures for the game to draw: runs of one colour, [x, y, length, colour as blue, green, red].
  const artRuns = {};
  window.__brb.badgeArt = (id) => {
    if (!artRuns[id]) artRuns[id] = (BADGE_ART[id] || []).flatMap((row, y) => [...row.matchAll(/([^.])\1*/g)].map((m) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(PAINT[m[1]].slice(i, i + 2), 16));
      return [m.index, y, m[0].length, b * 65536 + g * 256 + r];
    }));
    return artRuns[id];
  };
  // The options screen's grid, in the game's 960x540 pixels.
  const open = surface(290, 68, 'cursor:pointer;');
  function drawOpen() {
    const g = open.getContext('2d');
    g.clearRect(0, 0, 290, 68);
    text(g, 'BETTER RB', 138, 26, 1);
    button(g, [142, 0, 148, 68], RED, 'MENU');
  }

  // The title screen reads BETTER BOWL: the game's "RETRO BOWL" is covered and redrawn, in its font.
  const title = surface(340, 34, 'pointer-events:none;');
  let backdrop = '#000';         // what is behind it: black on the title screen, blue on the home screen
  function drawTitle() {
    const g = title.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = backdrop;
    g.fillRect(0, 0, 340, 34);
    if (!art.fonts.fnt_tecmo) return;
    text(g, 'BETTER', 5, 4, 0, 2, RED);
    text(g, 'BOWL', 215, 4, 0, 2);
  }

  const page = surface(960, 540, 'cursor:pointer;');
  const BACK = [16, 464, 68, 68];
  const rowOf = (i) => [166 + (i % 3) * 315, 108 + Math.floor(i / 3) * 96, 148, 68];
  // Two pages, one group to a column. REPLAYS_AT, PLAYBOOK_AT, HIGHLIGHTS_AT and TEAM_AT stand for the buttons that aren't on or off.
  const REPLAYS_AT = FEATURES.length, PLAYBOOK_AT = FEATURES.length + 1, HIGHLIGHTS_AT = FEATURES.length + 2, TEAM_AT = FEATURES.length + 3;
  const CHEATS = [590, 464, 168, 68];                 // next to PRACTICE
  const at = (name) => FEATURES.findIndex(([key]) => key === name);
  const MOD_PAGES = [
    ['OFFENSE', [
      ['PASSING', [at('qbMove'), at('longThrow'), at('pocket')]],
      ['PLAYS', [at('plays'), at('myPlays'), PLAYBOOK_AT]],
      ['PLAYERS', [at('badges'), at('positions'), at('runBlock')]],
    ]],
    ['SEASON', [
      ['CAREER', [at('bonus'), at('awards'), TEAM_AT]],
      ['CHALLENGE', [at('legend'), at('weather'), at('clutch')]],
      ['GAME DAY', [at('nflOt'), REPLAYS_AT, HIGHLIGHTS_AT]],
    ]],
  ];
  const PAGE_TABS = [[100, 464, 230, 68], [344, 464, 230, 68]], YELLOW = '#cccc00';
  let modPage = 0;
  const gridOf = (page) => [0, 1, 2].flatMap((row) => MOD_PAGES[page][1].map(([, list]) => list[row]));   // undefined where a group is shorter
  const spotOf = (i) => { const n = gridOf(modPage).indexOf(i); return n < 0 ? [-999, -999, 0, 0] : rowOf(n); };      // nowhere, if it is on the other page
  const infoOf = (i) => { const [x, y] = spotOf(i); return [x - 40, y + 32, 32, 32]; };
  const OK = [406, 388, 148, 68];
  let info = -1;                                      // which option's explanation is showing
  function drawInfo(g) {
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.fillRect(0, 0, 960, 540);
    const [, name, detail] = FEATURES[info] || ['', 'REPLAYS', REPLAY_INFO];
    const lines = detail.match(/.{1,42}(\s|$)/g), height = 172 + lines.length * 30, top = 270 - height / 2;     // as high as the text
    OK[1] = top + height - 84;
    button(g, [120, top, 720, height], BLUE);
    text(g, name, 480, top + 22, 0.5, 2);
    lines.forEach((line, n) => text(g, line.trim(), 480, top + 76 + n * 30, 0.5));
    button(g, OK, BLUE, 'OK');
  }
  function star(g, x, y, color) {
    if (!art.stars) return write(g, '*', x, y, 4, color);
    const { img, frame } = art.stars, [w, h] = frame.size;
    g.drawImage(tinted(img, frame.x, frame.y, w, h, color), 0, 0, w, h, x, y, w * 4, h * 4);
  }
  // The practice setup screen, opened from the mod page.
  const PRACTICE = [773, 464, 168, 68];
  let onPractice = false;
  const PANEL = '#1f50d0';
  function panel(g, [x, y, w, h]) {
    g.fillStyle = PANEL;
    g.fillRect(x + 3, y, w - 6, h);
    g.fillRect(x, y + 3, w, h - 6);
  }
  // One card per setting, two to a row.
  const cardOf = (i) => [i % 2 ? 490 : 90, 78 + (6 - steps().length) * 26 + Math.floor(i / 2) * 106, 380, 94];
  const less = (i) => { const [x, y] = cardOf(i); return [x + 12, y + 36, 64, 50]; };
  const more = (i) => { const [x, y, w] = cardOf(i); return [x + w - 79, y + 36, 64, 50]; };
  const START = [376, 396, 204, 68];
  function drawPractice(g) {
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, 'PRACTICE', 480, 19, 0.5, 2);
    steps().forEach(([label, value], i) => {
      const [x, y, w] = cardOf(i);
      panel(g, cardOf(i));
      text(g, label, x + w / 2, y + 11, 0.5);
      button(g, less(i), RED, '<');
      text(g, value(), x + w / 2, y + 52, 0.5);
      button(g, more(i), RED, '>');
    });
    button(g, START, RED, 'START');
    const notes = !practice.ready ? ['PRACTICE IS NOT AVAILABLE HERE.']
      : [{ static: 'EVERY PLAY STARTS AT THE SAME SPOT.', dynamic: 'A REAL DRIVE. IT STARTS OVER WHEN IT ENDS.', kicking: 'ONE FIELD GOAL AFTER ANOTHER.' }[practice.mode], practiceNote || 'NOTHING IN PRACTICE IS SAVED.'];
    notes.forEach((note, i) => text(g, note, 480, 476 + i * 28, 0.5));
    button(g, BACK, RED, '<');
  }
  // The CHEATS screens, opened from the mod page. What they change is in src/field/33-cheats.js.
  let onCheats = null, person = 0;                 // null, 'ask', 'menu', 'players' or 'coaches', or 'team' for the team file, which is no cheat
  const cheats = () => window.__brb.cheats || null;
  const cheatsOn = () => !!cheats() && cheats().on();
  const TURN_ON = [248, 380, 224, 68], CANCEL = [488, 380, 224, 68];
  const CREDITS = [130, 84, 700, 130], PLUS_10 = [398, 132, 194, 68], PLUS_100 = [608, 132, 194, 68];
  const PLAYERS = [130, 224, 340, 68], COACHES = [490, 224, 340, 68],
    EXPORT = [130, 300, 340, 68], IMPORT = [490, 300, 340, 68], HURT = [310, 300, 340, 68], MAX = [406, 464, 148, 68];
  const EARLIER_MAN = [90, 72, 64, 56], LATER_MAN = [806, 72, 64, 56];
  const valueCard = (i) => [i === 6 ? 290 : i % 2 ? 490 : 90, 142 + Math.floor(i / 2) * 79, 380, 74];
  const down = (i) => { const [x, y] = valueCard(i); return [x + 12, y + 14, 64, 46]; };
  const up = (i) => { const [x, y, w] = valueCard(i); return [x + w - 79, y + 14, 64, 46]; };

  const INJURIES = ['ON', 'FEWER', 'OFF'];         // kept with this career's options, and only for one with cheats on
  const injuries = () => (INJURIES.includes(settings.injuries) ? settings.injuries : 'ON');
  window.__brb.injuries = injuries;

  let teamNote = '';                               // what the last export or import did
  const teamFile = document.createElement('input');
  teamFile.type = 'file';
  teamFile.accept = '.json,application/json';
  teamFile.addEventListener('change', async () => {
    const file = teamFile.files[0];
    if (!file) return;
    teamNote = file.size > 200000 ? 'THAT IS NOT A TEAM FILE.' : cheats().importTeam(await file.text());
    teamFile.value = '';                           // so the same file can be picked again
    drawPage();
  });
  const teamImported = () => !!cheats() && cheats().imported();
  function saveTeam() {
    const text = cheats().exportTeam();
    if (!text) { teamNote = 'THAT DID NOT WORK.'; return; }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    link.download = 'better-bowl-team.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    teamNote = 'SAVED TO YOUR DOWNLOADS.';
  }

  function drawCheats(g) {
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    const c = cheats();
    if (onCheats === 'ask') {
      text(g, 'CHEATS', 480, 60, 0.5, 2);
      const ready = c && c.loaded();
      (!c ? ['CHEATS ARE NOT AVAILABLE HERE.'] : !ready ? ['LOAD A CAREER FIRST.']
        : ['FREE COACHING CREDITS, NO INJURIES, AND', 'CHANGE ANY PLAYER OR COACH ON YOUR TEAM.', '', 'THIS IS FOR GOOD. ONCE ON, CHEATS CAN', 'NEVER BE TURNED OFF FOR THIS SAVE.'])
        .forEach((line, i) => text(g, line, 480, 150 + i * 36, 0.5));
      if (ready) button(g, TURN_ON, RED, 'TURN ON');
      button(g, CANCEL, BLUE, 'CANCEL');
      return;
    }
    if (onCheats === 'team') {
      const has = c && c.loaded();
      text(g, 'TEAM FILE', 480, 19, 0.5, 2);
      ['EXPORT SAVES YOUR PLAYERS, BADGES, COACHES,', 'CREDITS, STADIUM AND PICKS TO A FILE.', 'IMPORT PUTS THEM ON THIS TEAM INSTEAD.'].forEach((line, i) => text(g, line, 480, 120 + i * 34, 0.5));
      if (has) { button(g, EXPORT, BLUE, 'EXPORT TEAM'); button(g, IMPORT, c.imported() ? RED : BLUE, 'IMPORT TEAM'); }
      text(g, !c ? 'NOT AVAILABLE HERE.' : !has ? 'LOAD A CAREER FIRST.' : teamNote, 480, has ? 392 : 300, 0.5);
      if (has) text(g, c.imported() ? 'THIS SAVE HAS IMPORTED A TEAM.' : 'IMPORTING MARKS THIS SAVE FOR GOOD.', 480, 240, 0.5, 1, '#ffe14d');
      button(g, BACK, RED, '<');
      return;
    }
    if (onCheats === 'menu') {
      text(g, 'CHEATS', 480, 19, 0.5, 2);
      panel(g, CREDITS);
      text(g, 'COACHING CREDITS', 480, 98, 0.5);
      text(g, String(c.credits()), 265, 146, 0.5, 2);
      button(g, PLUS_10, RED, 'ADD 10');
      button(g, PLUS_100, RED, 'ADD 100');
      button(g, PLAYERS, RED, 'EDIT PLAYERS');
      button(g, COACHES, RED, 'EDIT COACHES');
      button(g, HURT, injuries() === 'ON' ? BLUE : RED, `INJURIES: ${injuries()}`);
      button(g, BACK, RED, '<');
      return;
    }
    const all = c.people(onCheats);
    text(g, onCheats === 'players' ? 'EDIT PLAYERS' : 'EDIT COACHES', 480, 19, 0.5, 2);
    button(g, BACK, RED, '<');
    if (!all.length) { text(g, 'NOBODY HERE YET.', 480, 240, 0.5); return; }
    person = ((person % all.length) + all.length) % all.length;
    const p = all[person];
    text(g, p.name, 480, 78, 0.5);
    text(g, `${p.job}   ${person + 1} OF ${all.length}`, 480, 106, 0.5, 1, '#ffe14d');
    button(g, EARLIER_MAN, RED, '<');
    button(g, LATER_MAN, RED, '>');
    p.values.forEach((v, i) => {
      const [x, y, w] = valueCard(i);
      panel(g, valueCard(i));
      text(g, v.label, x + w / 2, y + 10, 0.5);
      button(g, down(i), RED, '<');
      text(g, v.text, x + w / 2, y + 42, 0.5);
      button(g, up(i), RED, '>');
    });
    button(g, MAX, RED, 'MAX');
  }

  function clickCheats(hit) {
    const c = cheats();
    if (onCheats === 'ask') {
      if (hit(CANCEL)) onCheats = null;
      else if (c && c.loaded() && hit(TURN_ON) && c.turnOn()) onCheats = 'menu';
      return;
    }
    if (hit(BACK)) { onCheats = ['menu', 'team'].includes(onCheats) ? null : 'menu'; return; }
    if (onCheats === 'team') {
      if (!c || !c.loaded()) return;
      if (hit(EXPORT)) saveTeam();
      else if (hit(IMPORT)) teamFile.click();
      return;
    }
    if (onCheats === 'menu') {
      if (hit(PLUS_10)) c.addCredits(10);
      else if (hit(PLUS_100)) c.addCredits(100);
      else if (hit(HURT)) { settings.injuries = INJURIES[(INJURIES.indexOf(injuries()) + 1) % INJURIES.length]; save(); }
      else if (hit(PLAYERS) || hit(COACHES)) { onCheats = hit(PLAYERS) ? 'players' : 'coaches'; person = 0; }
      return;
    }
    if (hit(EARLIER_MAN)) person--;
    else if (hit(LATER_MAN)) person++;
    else if (hit(MAX)) c.max(onCheats, person);
    else (c.people(onCheats)[person] || { values: [] }).values.forEach((_, i) => {
      if (hit(down(i))) c.step(onCheats, person, i, -1);
      else if (hit(up(i))) c.step(onCheats, person, i, 1);
    });
  }
  function drawPage() {
    const g = page.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (onPractice) return drawPractice(g);
    if (onPlays) return drawPlays(g);
    if (onCheats) return drawCheats(g);
    if (onClips) return drawClips(g);
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, 'BETTER RB', 480, 19, 0.5, 2);
    ['#b22234', WHITE, '#3c3b6e'].forEach((color, i) => {
      star(g, 223 + i * 32, 17, color);
      star(g, 707 - i * 32, 17, color);
    });
    MOD_PAGES[modPage][1].forEach(([title], i) => {
      g.fillStyle = PANEL;
      g.fillRect(8 + i * 315, 66, 311, 318);
      text(g, title, 163 + i * 315, 74, 0.5);
    });
    gridOf(modPage).forEach((i) => {
      if (i === undefined) return;
      const [name, label] = FEATURES[i] || (i === REPLAYS_AT ? ['replays', 'REPLAYS'] : ['', i === PLAYBOOK_AT ? 'PLAYBOOK' : i === TEAM_AT ? 'TEAM FILE' : 'HIGHLIGHTS']);
      const [x, y] = spotOf(i);
      if (i > REPLAYS_AT) {
        const off = i === PLAYBOOK_AT && !settings.myPlays;       // no playbook without MY PLAYS
        text(g, label, x - 4, y + 26, 1);
        button(g, spotOf(i), off || (i === TEAM_AT && !teamImported()) ? BLUE : RED, off ? 'OFF' : i === TEAM_AT && teamImported() ? 'IMPORTED' : 'OPEN');
        return;
      }
      text(g, label, x - 4, y + 10, 1);
      infoButton(g, infoOf(i));
      button(g, spotOf(i), (name === 'bonus' ? bonus() : settings[name]) ? RED : BLUE, name === 'bonus' ? BONUS[bonus()] : name === 'replays' ? REPLAYS[replays()] : name === 'clutch' ? CLUTCH[clutch()] : settings[name] ? 'ON' : 'OFF');
    });
    button(g, BACK, RED, '<');
    button(g, CHEATS, cheatsOn() ? RED : BLUE, 'CHEATS');
    button(g, PRACTICE, RED, 'PRACTICE');
    PAGE_TABS.forEach((spot, i) => button(g, spot, i === modPage ? YELLOW : BLUE, MOD_PAGES[i][0]));
    text(g, 'UNOFFICIAL MOD. CHANGES START NEXT PLAY.', 480, 412, 0.5);
    if (info >= 0) drawInfo(g);
  }
  let pageOpen = false;
  // Press one of the game's own buttons, given in its 960x540 pixels.
  function tap(x, y) {
    const canvas = document.querySelector('canvas'), r = canvas.getBoundingClientRect();
    const at = {
      clientX: r.left + x * r.width / 960, clientY: r.top + y * r.height / 540,
      button: 0, bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true,
    };
    const send = (phase, buttons) => {
      canvas.dispatchEvent(new PointerEvent(`pointer${phase}`, { ...at, buttons }));
      canvas.dispatchEvent(new MouseEvent(`mouse${phase}`, { ...at, buttons }));
    };
    send('move', 0);
    send('down', 1);
    // Hold until a few frames have been drawn: on a slow or busy page a timed release can land in
    // the same frame as the press, and the game then misses it.
    let frames = 0;
    (function hold() {
      if (++frames < (hurry ? 4 : 8)) requestAnimationFrame(hold); else send('up', 0);
    })();
  }
  // The MY PLAYS screens: your three plays, then pick a formation, then a route for each player.
  // The formations and routes come from src/field/25-playbook.js, the unlock rules from 26-my-plays.js.
  let onPlays = null;                    // null, 'plays', 'formation' or 'routes'
  let draft = null;                      // the play being drawn: { slot, formation, routes, flip, pick, look }
  const GRASS = '#4f9427', GRASS_DARK = '#478a22', GREEN = '#4be36a', SKY = '#7fb2ff', GRAY = '#5b6480';
  const LABELS = { quickout: 'QUICK OUT', offtackle: 'OFF TACKLE', leadout: 'LEAD OUT', bubble: 'SCREEN', 'empty wide back': 'EMPTY WIDE', 'receiver back': 'WR BACK' };
  const labelOf = (name) => LABELS[name] || name.toUpperCase();
  const starsOf = (half) => (half === null ? 'NONE' : `${half / 2} STARS`);
  const bookOf = () => { const b = window.__brb.playbook; return b && b.ratings ? b : null; };
  window.__brb.myPlays = () => (Array.isArray(settings.custom) ? settings.custom : []);

  function pixelLine(g, x0, y0, x1, y1, size, color) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / (size / 2)));
    g.fillStyle = color;
    for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n - size / 2), Math.round(y0 + (y1 - y0) * i / n - size / 2), size, size);
  }
  function man(g, x, y, size, color) {
    g.fillStyle = '#111';
    g.fillRect(x - 2 * size, y - size, 4 * size, 5 * size);
    g.fillStyle = color;
    g.fillRect(x - 2 * size, y - 4 * size, 4 * size, 3 * size);
    g.fillRect(x - 3 * size, y - size, 6 * size, 2.5 * size);
  }
  // Draws a formation and its routes. Upfield is right. The view is 500 by 336 game pixels, the ball `ball` from the left.
  function drawField(g, [x, y, w, h], formation, routes = [], flip = false, picked = -1, ball = 160, big = 3) {
    const book = bookOf(), f = book.formations[formation], k = w / 500, side = flip ? -1 : 1;
    const at = (depth, fieldY) => [x + (ball - depth) * k, y + (fieldY - 132) * k];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = GRASS;
    g.fillRect(x, y, w, h);
    for (let i = -4; i < 5; i++) {
      const at5 = x + (ball + i * 100) * k;                        // a line every 5 yards, blue where the ball is
      if (i % 2) { g.fillStyle = GRASS_DARK; g.fillRect(at5, y, 100 * k, h); }
      pixelLine(g, at5, y, at5, y + h, Math.max(1, 2 * k), i ? 'rgba(255,255,255,.55)' : '#5a7dff');
    }
    const thin = w < 300, size = thin ? 1 : big, line = thin ? 2 : 5;
    book.jobs.forEach((job, i) => {
      if (!routes[i]) return;
      const [depth, width] = f[job], y0 = 300 + book.spread(f, width, side, 300), block = book.blocks.includes(routes[i]);
      const back = (job === 'RB' && !f.out) || f.ball === job;
      const color = i === picked ? '#ffe14d' : block ? WHITE : back ? SKY : GREEN;
      let [px, py] = at(depth, y0);
      for (const [up, to] of book.bend(y0, book.routes[routes[i]], -(Math.sign(width) || 1) * side)) {
        const [nx, ny] = at(depth - up * 20, to);
        pixelLine(g, px, py, nx, ny, line, color);
        [px, py] = [nx, ny];
      }
      g.fillStyle = color;
      if (block) g.fillRect(px - line / 2, py - line * 1.5, line, line * 3); else g.fillRect(px - line, py - line, line * 2, line * 2);
    });
    for (const [depth, width] of [[10, 0], [15, -15], [15, 15], [20, -30], [20, 30]]) man(g, ...at(depth, 300 + width), size, '#c9ccd6');
    const [qx, qy] = at(f.under ? 40 : 100, 300);
    man(g, qx, qy, size, '#ff9d2e');
    if (!thin) write(g, 'QB', Math.round(f.under ? qx - 12 : qx - 48), Math.round(f.under ? qy - 4 * size - 17 : qy - 7), 2, '#ff9d2e');   // under center there is only room above him
    book.jobs.forEach((job, i) => {
      const [px, py] = at(f[job][0], 300 + book.spread(f, f[job][1], side, 300));
      man(g, px, py, size, i === picked ? '#ffe14d' : RED);
      const crowded = book.jobs.some((o) => o !== job && f[o][0] > f[job][0] && f[o][0] - f[job][0] < 50 && Math.abs(f[o][1] - f[job][1]) < 30);
      const below = f.under && job !== 'RB' && f[job][0] >= 60;      // between the QB and the back
      if (!thin) write(g, job, Math.round(below ? px - job.length * 6 : crowded ? px + 20 : px - 24 - job.length * 12), Math.round(below ? py + 4 * size + 3 : py - 7), 2, i === picked ? '#ffe14d' : WHITE);
    });
    g.restore();
  }
  // A small picture of one route, facing the same way as the field. down: 1 if the middle of the field is below him.
  function drawRoute(g, [x, y, w, h], route, down) {
    const steps = [[0, 0], ...bookOf().routes[route]].map(([up, a]) => [up * 20, a * down]);
    const range = (n) => { const all = steps.map((s) => s[n]); return [Math.min(...all), Math.max(...all)]; };
    const [back, far] = range(0), [top, bottom] = range(1);
    const k = Math.min(w / Math.max(far - back, 160), h / Math.max(bottom - top, 60));
    const at = ([up, a]) => [x + (w - (far - back) * k) / 2 + (up - back) * k, y + h / 2 + (a - (top + bottom) / 2) * k];
    const color = bookOf().blocks.includes(route) ? WHITE : GREEN;
    for (let i = 1; i < steps.length; i++) pixelLine(g, ...at(steps[i - 1]), ...at(steps[i]), 4, color);
    const end = at(steps[steps.length - 1]), start = at(steps[0]);
    g.fillStyle = color;
    g.fillRect(Math.round(end[0]) - 4, Math.round(end[1]) - 4, 8, 8);
    man(g, Math.round(start[0]), Math.round(start[1]), 1.5, RED);
  }

  const cardAt = (i) => [36 + i * 302, 104, 284, 336], cardButton = (i) => [36 + i * 302 + 52, 372, 180, 58];
  const LOOK = [184, 62, 592, 398], EARLIER = [76, 230, 72, 62], LATER = [812, 230, 72, 62], PICK = [390, 472, 180, 58];
  const ROUTES_BALL = 200, FIELD = [24, 58, 500, 336], SAVE = [762, 466, 180, 62], FLIP = [612, 466, 140, 62], CHANGE = [418, 466, 184, 62];
  const jobAt = (i) => [22 + i * 101, 402, 98, 54];
  const routeAt = (i) => [542 + (i % 3) * 134, 82 + Math.floor(i / 3) * 75, 128, 70];

  function drawPlays(g) {
    const book = bookOf();
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    button(g, BACK, RED, '<');
    if (!book) { text(g, 'MY PLAYS', 480, 19, 0.5, 2); text(g, 'NOT AVAILABLE HERE.', 480, 250, 0.5); return; }
    if (onPlays === 'formation') {
      const names = Object.keys(book.formations);
      text(g, labelOf(names[draft.look]), 480, 14, 0.5, 2);
      drawField(g, LOOK, names[draft.look], [], false, -1, 270, 4);
      button(g, EARLIER, RED, '<');
      button(g, LATER, RED, '>');
      button(g, PICK, RED, 'PICK');
      text(g, `${draft.look + 1} OF ${names.length}`, 680, 490, 0.5);
      return;
    }
    if (onPlays === 'routes') {
      const job = book.jobs[draft.pick];
      text(g, `PLAY ${draft.slot + 1}: ${labelOf(draft.formation)}`, 480, 14, 0.5, 2);
      drawField(g, FIELD, draft.formation, draft.routes, draft.flip, draft.pick, ROUTES_BALL);
      book.jobs.forEach((name, i) => button(g, jobAt(i), i === draft.pick ? RED : draft.routes[i] ? PANEL : GRAY, name));
      text(g, `${job} ROUTE`, 741, 58, 0.5);
      book.choices(draft.formation, job).forEach((route, i) => {
        const [x, y, w] = routeAt(i), chosen = draft.routes[draft.pick] === route, label = labelOf(route);
        g.fillStyle = chosen ? '#ffe14d' : PANEL;
        g.fillRect(x, y, w, 70);
        g.fillStyle = GRASS;
        g.fillRect(x + 3, y + 3, w - 6, 47);
        drawRoute(g, [x + 14, y + 11, w - 28, 30], route, book.formations[draft.formation][job][1] * (draft.flip ? -1 : 1) >= 0 ? -1 : 1);
        write(g, label, Math.round(x + (w - textWidth(label, 2)) / 2), y + 53, 2, chosen ? '#111' : WHITE);
      });
      const left = draft.routes.filter((r) => !r).length;
      text(g, left ? `${left} LEFT TO PICK` : 'READY TO SAVE', 250, 486, 0.5);
      button(g, CHANGE, RED, 'FORMATION');
      button(g, FLIP, RED, 'FLIP');
      button(g, SAVE, left ? GRAY : RED, 'SAVE');
      return;
    }
    const ratings = book.ratings();
    text(g, 'MY PLAYS', 480, 19, 0.5, 2);
    text(g, ratings.oc === null && ratings.qb === null ? 'LOAD YOUR CAREER TO SEE WHAT IS UNLOCKED.' : `OFF. COORDINATOR: ${starsOf(ratings.oc)}   QB: ${starsOf(ratings.qb)}`, 480, 70, 0.5);
    book.unlocks.forEach((need, i) => {
      const [x, y, w] = cardAt(i), mid = x + w / 2, play = window.__brb.myPlays()[i], ok = book.valid(play), open = book.unlocked(i, ratings);
      panel(g, cardAt(i));
      text(g, `PLAY ${i + 1}`, mid, y + 12, 0.5);
      if (ok) {
        drawField(g, [x + 14, y + 42, 256, 172], play.formation, play.routes, play.flip);
        if (!open) {
          g.fillStyle = 'rgba(60,64,78,.72)';
          g.fillRect(x + 14, y + 42, 256, 172);
          padlock(g, mid, y + 128, 6);
        }
      }
      else { g.fillStyle = '#1a3f9f'; g.fillRect(x + 14, y + 42, 256, 172); text(g, open ? 'EMPTY' : 'LOCKED', mid, y + 118, 0.5); }
      if (open) {
        if (ok) text(g, labelOf(play.formation), mid, y + 230, 0.5);
        button(g, cardButton(i), RED, ok ? 'EDIT' : 'CREATE');
      } else {
        text(g, ok ? 'LOCKED. NEEDS A' : 'NEEDS A', mid, y + 230, 0.5);
        const needs = [need.oc && `${need.oc / 2} STAR OC`, need.qb && `${need.qb / 2} STAR QB`].filter(Boolean);
        needs.forEach((line, n) => text(g, n ? `AND ${line}` : line, mid, y + 262 + n * 30, 0.5));
      }
    });
    text(g, 'CALL EACH PLAY ONCE PER GAME.', 500, 466, 0.5);
    text(g, 'NO LIMIT IN PRACTICE.', 500, 496, 0.5);
  }

  function clickPlays(hit) {
    const book = bookOf();
    if (hit(BACK) || !book) {
      onPlays = onPlays === 'plays' || !book ? null : onPlays === 'formation' && draft.formation ? 'routes' : 'plays';
      return;
    }
    if (onPlays === 'plays') {
      const i = book.unlocks.findIndex((_, n) => hit(cardButton(n)));
      if (i < 0 || !book.unlocked(i)) return;
      const play = window.__brb.myPlays()[i];
      draft = book.valid(play) ? { slot: i, formation: play.formation, routes: [...play.routes], flip: !!play.flip, pick: 0 } : { slot: i, formation: null, routes: [], flip: false, pick: 0, look: 0 };
      onPlays = draft.formation ? 'routes' : 'formation';
    } else if (onPlays === 'formation') {
      const names = Object.keys(book.formations), step = hit(LATER) ? 1 : hit(EARLIER) ? -1 : 0;
      draft.look = (draft.look + step + names.length) % names.length;      // goes round
      if (!hit(PICK)) return;
      const name = names[draft.look];
      if (name !== draft.formation) Object.assign(draft, { formation: name, routes: book.jobs.map(() => null), pick: 0 });
      onPlays = 'routes';
    } else {
      const f = book.formations[draft.formation], k = FIELD[2] / 500;
      const near = book.jobs.findIndex((job, i) => hit(jobAt(i)) || hit([FIELD[0] + (ROUTES_BALL - f[job][0]) * k - 14, FIELD[1] + (168 + book.spread(f, f[job][1], draft.flip ? -1 : 1, 300)) * k - 14, 28, 28]));
      if (near >= 0) { draft.pick = near; return; }
      const route = book.choices(draft.formation, book.jobs[draft.pick]).find((_, i) => hit(routeAt(i)));
      if (route) {
        draft.routes[draft.pick] = route;
        const next = draft.routes.findIndex((r) => !r);              // on to the next player without one
        if (next >= 0) draft.pick = next;
      } else if (hit(CHANGE)) {
        draft.look = Object.keys(book.formations).indexOf(draft.formation);
        onPlays = 'formation';
      } else if (hit(FLIP)) draft.flip = !draft.flip;
      else if (hit(SAVE) && draft.routes.every(Boolean)) {
        const mine = [0, 1, 2].map((n) => window.__brb.myPlays()[n] || null);
        mine[draft.slot] = { formation: draft.formation, routes: draft.routes, flip: draft.flip };
        settings.custom = mine;
        settings.myPlays = true;                                     // you just made one, so switch it on
        save();
        onPlays = 'plays';
      }
    }
  }

  // A yellow padlock around a middle point, on squares of the given size.
  function padlock(g, x, y, size) {
    const art = (color, l, t, w, h) => { g.fillStyle = color; g.fillRect(Math.round(x + l * size), Math.round(y + t * size), w * size, h * size); };
    art('#111', -6, -1, 12, 9);
    art('#111', -5, -8, 10, 8);
    art('#e8e8e8', -4, -7, 8, 2);
    art('#e8e8e8', -4, -7, 2, 7);
    art('#e8e8e8', 2, -7, 2, 7);
    art('#111', -2, -5, 4, 5);
    art('#ffd23d', -5, 0, 10, 7);
    art('#111', -1, 2, 2, 3);
  }

  // Before the snap: a button for each of your plays, with a lock on any your team can't run any more. Keys 1, 2 and 3 do the same.
  const calls = surface(330, 44, 'cursor:pointer;');
  const cg = calls.getContext('2d');
  let ready = [], callsDrawn = '';
  const callAt = (i) => [330 - (ready.length - i) * 110, 0, 108, 44];
  function drawCalls(canvas, inMatch) {
    const book = bookOf();
    ready = inMatch && book && !paused ? book.calls() : [];
    const now = JSON.stringify(ready);
    if (now !== callsDrawn) {
      callsDrawn = now;
      cg.imageSmoothingEnabled = false;
      cg.clearRect(0, 0, 330, 44);
      ready.forEach((c, i) => {
        const [x, y, w, h] = callAt(i), locked = c.locked && !c.on;
        button(cg, callAt(i), c.on ? BLUE : c.used || locked ? GRAY : RED, c.used && !c.on ? 'USED' : `PLAY ${c.n + 1}`);
        if (!locked) return;
        cg.fillStyle = 'rgba(40,44,58,.65)';
        cg.fillRect(x + 6, y + 3, w - 9, h - 10);
        padlock(cg, x + (w + 3) / 2, y + 19, 2);
      });
    }
    place(calls, canvas, 312, 246, 165, 22, ready.length > 0);
  }
  calls.addEventListener('click', (e) => {
    const r = calls.getBoundingClientRect(), px = (e.clientX - r.left) * 330 / r.width;
    const c = ready.find((_, i) => { const [x, , w] = callAt(i); return px >= x && px <= x + w; });
    if (c) bookOf().call(c.n);
  });
  window.addEventListener('keydown', (e) => {
    const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
    if (n >= 0 && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && ready.some((c) => c.n === n)) bookOf().call(n);
  });

  // The BADGES screen, opened from a player's profile, and the weather sign before the snap.
  // What each badge does is in src/field/32-badges.js.
  const badgeOpen = surface(148, 68, 'cursor:pointer;');
  const badgePage = surface(960, 540, 'cursor:pointer;');
  const PAY_COLOR = '#1f8f3a';
  const PICKS = [0, 1, 2].map((i) => [40 + i * 300, 112, 280, 330]);
  const pickOf = ([x, y, w]) => [x + (w - 180) / 2, y + 264, 180, 54];
  let badgesOpen = false, sureOf = null;           // sureOf: the badge that costs credits if it is pressed once more
  const costOf = (p, id) => (p.picked.includes(id) ? p.cost : 0);           // only taking one off costs
  const isFull = (p, id) => p.picked.length >= p.slots && !p.picked.includes(id);
  const profileOf = () => (window.__brb.badges ? window.__brb.badges.profile() : null);
  // The button in the row under a player's page.
  function drawBadgeOpen() { const g = badgeOpen.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 148, 68); button(g, [0, 0, 148, 68], RED, 'BADGES'); }
  drawBadgeOpen();
  // The badges he is wearing, in the gap under VALUE. Two long names don't fit, then it is only the pictures.
  const badgeWorn = surface(380, 38, 'pointer-events:none;'), WORN_SPOT = [39, 128, 190, 19];
  let wornShown = '';
  function drawWorn(his) {
    if (wornShown === his.picked.join()) return;
    wornShown = his.picked.join();
    const g = badgeWorn.getContext('2d'), named = his.picked.map((id) => [id, (his.list.find(([one]) => one === id) || [])[1] || '']);
    const wide = ([, name]) => 42 + measure(name, 1) + 16, names = named.reduce((sum, one) => sum + wide(one), 0) <= 396;
    g.clearRect(0, 0, 380, 38);
    let x = 0;
    for (const one of named) {
      if (BADGE_ART[one[0]]) drawIcon(g, BADGE_ART[one[0]], x, 2, 2);
      if (names) text(g, one[1], x + 42, 12);
      x += names ? wide(one) : 44;
    }
  }
  function wrap(line, width) {
    const out = [''];
    for (const word of line.split(' ')) {
      if (measure(`${out[out.length - 1]} ${word}`, 1) > width) out.push(word); else out[out.length - 1] = `${out[out.length - 1]} ${word}`.trim();
    }
    return out;
  }
  function drawBadges() {
    const g = badgePage.getContext('2d'), p = profileOf();
    if (!p) { badgesOpen = false; return; }
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, p.name, 480, 19, 0.5, 2);
    text(g, !p.slots ? 'BADGES OPEN AT 5 STARS.' : `PICK ${p.slots}.`, 480, 88, 0.5);
    if (p.slots && p.cost) creditText(g, `${p.credits}$`, 40, 28);
    p.list.forEach(([id, name, about], i) => {
      const [x, y, w, h] = PICKS[i], has = p.picked.includes(id);
      box(g, x, y, w, h, has ? RED : NAVY);
      if (BADGE_ART[id]) drawIcon(g, BADGE_ART[id], x + w / 2 - 32, y + 12, 4);
      text(g, name, x + w / 2, y + 84, 0.5);
      const lines = wrap(about, w - 30), step = Math.min(24, 148 / lines.length);          // all of it above the button
      lines.forEach((line, n) => text(g, line, x + w / 2, Math.round(y + 112 + n * step), 0.5));
      if (!p.slots) return;
      const spot = pickOf(PICKS[i]), price = p.cost ? ` ${p.cost}$` : '', poor = p.credits < p.cost;
      button(g, spot, sureOf === id ? (poor ? '#5b6480' : PAY_COLOR) : has ? NAVY : isFull(p, id) ? '#5b6480' : BLUE);
      creditText(g, sureOf === id ? (poor ? price.trim() : `PAY${price}`) : has ? `REMOVE${price}` : isFull(p, id) ? 'FULL' : 'PICK', spot[0] + 92, spot[1] + 18, 0.5);
    });
    const nameOf = (id) => p.list.find(([one]) => one === id)[1];
    if (sureOf) text(g, p.credits >= p.cost ? `${nameOf(sureOf)} COMES OFF. PRESS AGAIN TO PAY.` : 'NOT ENOUGH CREDITS.', 480, 454, 0.5, 1, '#ffe14d');
    else if (p.slots && p.picked.length >= p.slots) text(g, 'REMOVE A BADGE TO PICK ANOTHER.', 480, 454, 0.5);
    else if (p.slots === 1) text(g, 'A SECOND BADGE OPENS AT 6 STARS.', 480, 454, 0.5);
    button(g, BACK, RED, '<');
  }
  badgeOpen.addEventListener('click', () => { badgesOpen = true; sureOf = null; drawBadges(); });
  badgePage.addEventListener('click', (e) => {
    const r = badgePage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, p = profileOf();
    if (!p || hit(BACK)) { badgesOpen = false; return; }
    const at = PICKS.findIndex((card) => hit(pickOf(card)));
    const id = at >= 0 && p.slots ? p.list[at][0] : null, again = id !== null && sureOf === id;
    if (id && isFull(p, id)) return;
    if (again && p.credits < p.cost) return;
    sureOf = id && !again && costOf(p, id) ? id : null;
    if (id && !sureOf) window.__brb.badges.pick(id);
    drawBadges();
  });

  // RAIN or SNOW, and how strong the wind is with an arrow the way it blows, longer and coloured by how strong it is, and
  // how many yards it moves a 40 yard pass. The same number, 0 to 9, the game shows on kicks.
  const WIND_COLORS = [WHITE, '#4be36a', '#ffe14d', '#ff3b30', '#8a0000'];
  const windColor = (n) => WIND_COLORS[n <= 2 ? 0 : n <= 4 ? 1 : n <= 6 ? 2 : n <= 8 ? 3 : 4];
  const skySign = surface(300, 30, 'pointer-events:none;');
  let skyShown = '';
  function drawSky(canvas, inMatch) {
    const sky = inMatch && window.__brb.sky ? window.__brb.sky() : null;
    if (sky) {
      const label = [['', 'RAIN', 'SNOW'][sky.type], sky.wind > 0 ? String(sky.wind) : ''].filter(Boolean).join('  ');
      const yards = sky.yards > 0 ? `${sky.yards} YD` : '', now = `${label}|${sky.dir}|${yards}`;
      if (skyShown !== now) {
        skyShown = now;
        const g = skySign.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.clearRect(0, 0, 300, 30);
        g.fillStyle = 'rgba(0,0,0,.75)';                // it sits on the crowd
        g.fillRect(0, 0, 14 + measure(label, 1) + (sky.wind > 0 ? 38 : 0) + (yards ? measure(yards, 1) + 8 : 0), 30);
        text(g, label, 7, 6);
        if (sky.wind > 0) {
          const a = sky.dir * Math.PI / 4, dx = Math.cos(a), dy = -Math.sin(a), x = measure(label, 1) + 31, y = 15;
          const n = sky.wind, long = 10 * sky.share, head = 4 + 4 * sky.share, arrow = (width, color) => {
            pixelLine(g, x - dx * long, y - dy * long, x + dx * long, y + dy * long, width, color);
            for (const turn of [2.5, -2.5]) pixelLine(g, x + dx * long, y + dy * long, x + dx * long + Math.cos(-a + turn) * head, y + dy * long + Math.sin(-a + turn) * head, width, color);
          };
          if (n > 8) arrow(8, WHITE);                      // the dark reds need an outline to show up
          arrow(4, windColor(n));
          text(g, yards, x + 22, 6);
        }
      }
    }
    place(skySign, canvas, window.__brb.replaying && window.__brb.replaying() ? 52 : 8, 22, 150, 15, !!sky);      // the game's replay mark is in the corner
  }

  // The red circle of the DIME badge, on the grass where the pass will come down.
  const ring = surface(48, 28, 'pointer-events:none;');
  // Zoomed out that far there is nothing above the crowd, so the mod draws more stands (src/field/51-stands.js). If it can't, the scoreboard reaches down to the crowd.
  const HUD = 16.8, band = surface(4, 4, 'pointer-events:none;background:#000;');
  (() => {
    const g = ring.getContext('2d');
    for (let y = 0; y < 14; y++) for (let x = 0; x < 24; x++) {
      const far = Math.hypot((x - 11.5) / 11.5, (y - 6.5) / 6.5), dot = Math.hypot((x - 11.5) / 2.2, (y - 6.5) / 1.4) < 1;
      if (dot || (far <= 1.02 && far > 0.78)) { g.fillStyle = RED; g.fillRect(x * 2, y * 2, 2, 2); }
    }
  })();
  // While the camera is still on its way there: an arrow at the edge, so the circle is only ever shown where the ball lands.
  const further = [1, -1].map((way) => {
    const c = surface(20, 28, 'pointer-events:none;'), g = c.getContext('2d');
    for (let y = 0; y < 14; y++) {
      const n = Math.min(y, 13 - y) + 2;
      g.fillStyle = RED;
      g.fillRect(way > 0 ? 0 : 20 - n * 2, y * 2, n * 2, 2);
    }
    return c;
  });
  let aiming = false;                              // only a match has a ball to look at
  function moveRing() {
    const canvas = document.querySelector('canvas'), view = window.__brb.view, spot = aiming && !paused && view && window.__brb.dime ? window.__brb.dime() : null;
    const k = view ? 480 / view.w : 1, w = 24 * k, h = 14 * k;
    const x = spot ? (spot.x - view.x) * k : 0, y = spot ? (spot.y - view.y) * 270 / view.h : 0;
    const seen = spot && x > w / 2 && x < 480 - w / 2;
    if (canvas && seen) place(ring, canvas, x - w / 2, y - h / 2, w, h, true);
    else if (ring.style.display !== 'none') ring.style.display = 'none';
    further.forEach((arrow, left) => {
      if (canvas && spot && !seen && (x < 240) === (left === 1)) place(arrow, canvas, left ? 4 : 466, y - 7, 10, 14, true);
      else if (arrow.style.display !== 'none') arrow.style.display = 'none';
    });
    const gap = canvas && view && aiming && !paused ? -view.y * 270 / view.h : 0;
    place(band, canvas, 0, HUD, 480, gap - HUD + 0.5, gap > HUD && !window.__brb.stands);
    nextFrame(moveRing);
  }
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

  // The little signs over a player: red with its picture when his badge just helped, black for a broken up pass or a wet ball.
  // The field code calls __brb.pop(words, side, where), and where() is his spot on the field.
  const POP_TIME = 1900, POP_LIMIT = 4;
  let pops = [];
  const freePops = [];
  const clearPops = () => { for (const p of pops) { p.node.style.display = 'none'; freePops.push(p.node); } pops = []; };
  window.__brb.clearSigns = clearPops;
  window.__brb.pop = (words, side, where, badge) => {
    if (pops.length >= POP_LIMIT) { const old = pops.shift(); old.node.style.display = 'none'; freePops.push(old.node); }
    const node = freePops.pop() || surface(10, 38, 'pointer-events:none;'), ours = side === 'ours';
    const wide = Math.ceil(measure(words, 1)) + (ours ? 60 : 22);
    node.width = wide;                                  // this also clears it
    const g = node.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = ours ? WHITE : '#000';
    g.fillRect(3, 0, wide - 6, 38);
    g.fillRect(0, 3, wide, 32);
    if (ours) {
      g.fillStyle = RED;
      g.fillRect(6, 3, wide - 12, 32);
      g.fillRect(3, 6, wide - 6, 26);
      g.fillStyle = NAVY;
      g.fillRect(4, 3, 34, 32);
      if (BADGE_ART[badge]) drawIcon(g, BADGE_ART[badge], 5, 3, 2);
    }
    text(g, words, ours ? 46 : 11, 10);
    pops.push({ node, wide, where, at: performance.now(), row: pops.length ? (pops[pops.length - 1].row + 1) % POP_LIMIT : 0 });
    if (pops.length === 1) nextFrame(movePops);
  };
  function movePops() {
    const now = performance.now(), canvas = document.querySelector('canvas'), view = window.__brb.view;
    pops = pops.filter((p) => {
      const age = now - p.at;
      if (age < POP_TIME && canvas && view && !paused) {
        let spot = p.spot || { x: view.x + view.w / 2, y: view.y + view.h / 3 };
        try { spot = p.spot = p.where(); } catch (e) { /* he is gone: stay where he was */ }
        const w = p.wide / 2, rise = Math.min(age / 120, 1) * 10;
        const x = clampTo((spot.x - view.x) * 480 / view.w - w / 2, 4, 476 - w);
        const y = clampTo((spot.y - view.y) * 270 / view.h - 42 - rise - p.row * 21, 20, 245);
        p.node.style.opacity = age > POP_TIME - 250 ? (POP_TIME - age) / 250 : 1;
        place(p.node, canvas, x, y, w, 19, true);
        return true;
      }
      if (paused && age < POP_TIME) { p.node.style.display = 'none'; return true; }
      p.node.style.display = 'none';
      freePops.push(p.node);
      return false;
    });
    if (pops.length) nextFrame(movePops);
  }
  const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // The coin toss before NFL overtime. The game stands still (gated, in 80-pause.js) until it is settled.
  // The field code calls __brb.coinToss(done), and gets done(true) if you kick off, done(false) if you get the ball first.
  const FLIP_TIME = 1700, TURNS = 6;                    // ms in the air, and half turns
  const LEFT = [300, 380, 172, 68], RIGHT = [492, 380, 172, 68], MIDDLE = [396, 380, 172, 68], COIN = 9;   // COIN: its radius, in blocks
  const tossPage = surface(960, 540, 'cursor:pointer;');
  let toss = null;                                      // { done, step: 'call' | 'flip' | 'won' | 'lost', call, side, youKick }
  function drawCoin(g, x, y, side, squash) {
    const block = 6, wide = Math.abs(squash);
    for (let row = -COIN; row <= COIN; row++) {
      const half = Math.round(Math.sqrt((COIN + 0.4) ** 2 - row * row) * wide);
      const inner = Math.abs(row) > COIN - 2 ? -1 : Math.round(Math.sqrt((COIN - 1.6) ** 2 - row * row) * wide);
      g.fillStyle = '#a87808';
      g.fillRect(x - half * block, y + row * block, Math.max(2 * half, 1) * block, block);
      g.fillStyle = '#f8c830';
      if (inner > 0) g.fillRect(x - inner * block, y + row * block, 2 * inner * block, block);
    }
    if (wide > 0.6) text(g, side[0], x, y - 11, 0.5, 2, '#7a5200');
  }
  function drawToss(up = 0, squash = 1) {
    const g = tossPage.getContext('2d'), { step, call, side, youKick } = toss;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 960, 540);
    g.fillStyle = 'rgba(0,0,0,.65)';
    g.fillRect(0, 0, 960, 540);
    button(g, [200, 60, 560, 412], BLUE);
    text(g, 'OVERTIME COIN TOSS', 482, 84, 0.5);
    drawCoin(g, 482, 205 - up, up ? (squash > 0 ? 'HEADS' : 'TAILS') : side || 'HEADS', squash);
    const say = (first, second) => { text(g, first, 482, 294, 0.5); text(g, second, 482, 328, 0.5); };
    if (step === 'call') { say('CALL THE TOSS.', 'BOTH TEAMS WILL GET THE BALL.'); button(g, LEFT, RED, 'HEADS'); button(g, RIGHT, RED, 'TAILS'); }
    if (step === 'flip') say(`YOU CALLED ${call}.`, '');
    if (step === 'won') { say(`${side}! YOU WON THE TOSS.`, 'WHAT DO YOU WANT TO DO?'); button(g, LEFT, RED, 'RECEIVE'); button(g, RIGHT, RED, 'KICK'); }
    if (step === 'lost') { say(`${side}! YOU LOST THE TOSS.`, youKick ? 'THEY WANT THE BALL FIRST.' : 'THEY KICK. YOUR BALL FIRST.'); button(g, MIDDLE, RED, 'OK'); }
  }
  function flip(call) {
    const started = performance.now();
    toss.step = 'flip';
    toss.call = call;
    toss.side = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
    const landsOn = toss.side === 'HEADS' ? 1 : -1;     // the turns are even, so it ends the way it starts
    (function fly() {
      const t = Math.min((performance.now() - started) / FLIP_TIME, 1);
      if (t < 1) { drawToss(1 + Math.sin(t * Math.PI) * 45, landsOn * Math.cos(t * TURNS * Math.PI)); nextFrame(fly); return; }
      toss.step = toss.side === call ? 'won' : 'lost';
      if (toss.step === 'lost') toss.youKick = Math.random() < 0.5;       // the other team picks
      drawToss();
    })();
  }
  function endToss(youKick) {
    const { done } = toss;
    toss = null;
    update();
    try { done(youKick); } finally { held.splice(0).forEach(nextFrame); }
  }
  window.__brb.coinToss = (done) => { toss = { done, step: 'call' }; gateFrames(); drawToss(); update(); };
  tossPage.addEventListener('click', (e) => {
    if (!toss) return;
    const r = tossPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h;
    if (toss.step === 'call') { if (hit(LEFT)) flip('HEADS'); else if (hit(RIGHT)) flip('TAILS'); }
    else if (toss.step === 'won') { if (hit(LEFT)) endToss(false); else if (hit(RIGHT)) endToss(true); }
    else if (toss.step === 'lost' && hit(MIDDLE)) endToss(toss.youKick);
  });
  // BY SEASON: a page with a player's stats one season to a row, opened from his stats page, on the roster and in the hall
  // of fame. What is in it comes from src/field/38-season-stats.js.
  const seasonOpen = surface(120, 68, 'cursor:pointer;');
  const seasonPage = surface(960, 540, 'cursor:pointer;');
  const SEASON_ROWS = 8, SEASON_TOP = 194, SEASON_LINE = 27;
  const SEASON_UP = [780, 464, 68, 68], SEASON_DOWN = [872, 464, 68, 68], PER_WIDE = 186;
  const FACT = '#a9c4ff';
  // The game's own arrows to the player before and after, and where they are on its page underneath.
  const PLAYER_ARROWS = [[[16, 10, 56, 44], '<', 26, -1], [[888, 10, 56, 44], '>', 933, 1]];
  const tableButton = (i) => [98 + i * 162, 464, 158, 68], perButton = (his) => [...tableButton(his.tables.length).slice(0, 2), PER_WIDE, 68];     // right after the tables
  let per = 0, seasonsUp = false, seasonTable = 0, seasonAt = 0, seasonOf = '';     // seasonAt: how many seasons are scrolled away below, 0 shows the latest
  // Two lines in the row at the bottom, or one where there is more room.
  function drawSeasonOpen(wide = 120) {
    const g = seasonOpen.getContext('2d');
    seasonOpen.width = wide;                                   // also clears it
    g.imageSmoothingEnabled = false;
    button(g, [0, 0, wide, 68], RED, wide > 120 ? 'BY SEASON' : '');
    if (wide <= 120) ['BY', 'SEASON'].forEach((line, i) => text(g, line, wide / 2 + 2, 15 + i * 20, 0.5));
  }
  drawSeasonOpen();
  // An arrow of blocks, up (-1) or down (1).
  function scrollButton(g, box, way, live) {
    button(g, box, live ? RED : GRAY, '');
    g.fillStyle = WHITE;
    for (let i = 0; i < 4; i++) g.fillRect(box[0] + 36 - 4 * (i + 1), box[1] + 22 + (way < 0 ? i : 3 - i) * 4, 8 * (i + 1), 4);
  }
  // His awards on one line: the picture, the name and how many, so this also tells what the pictures in the rows are.
  function drawAwards(g, awards, left, y, right = 954) {
    if (!awards.length) { text(g, 'NONE', left, y + 4); return; }
    const many = (n) => (n > 1 ? `X${n}` : ''), wide = (names) => awards.reduce((sum, { key, name, n }) => sum + awardWide(key) + measure(names ? [name, many(n)].join(' ').trim() : many(n), 1) + 14, 0);
    const names = left + wide(true) <= right;                     // without the names if he won everything
    awards.reduce((x, { key, name, n }) => {
      const words = names ? [name, many(n)].join(' ').trim() : many(n);
      drawAward(g, key, x, y);
      text(g, words, x + awardWide(key), y + 4);
      return x + awardWide(key) + measure(words, 1) + 14;
    }, left);
  }
  // How far the seasons can scroll.
  const seasonsAway = (his) => Math.max(0, his.tables[0].rows.length - SEASON_ROWS);
  function scrollSeasons(to) {
    const his = window.__brb.bySeason(), at = his ? Math.max(0, Math.min(seasonsAway(his), to)) : seasonAt;
    if (at !== seasonAt) { seasonAt = at; drawSeasons(); }
  }
  function drawSeasons() {
    const g = seasonPage.getContext('2d'), his = window.__brb.bySeason([0, 1, window.__brb.seasonGames()][per]);
    if (!his) { seasonsUp = false; return; }
    if (his.id !== seasonOf) { seasonOf = his.id; seasonTable = 0; seasonAt = 0; }
    const table = his.tables[seasonTable] || his.tables[0], away = seasonsAway(his);
    seasonAt = Math.min(seasonAt, away);
    const end = table.rows.length - seasonAt, rows = table.rows.slice(Math.max(0, end - SEASON_ROWS), end);
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, his.name, 480, 19, 0.5, 2);
    g.fillStyle = PANEL;
    g.fillRect(12, 54, 936, 106);
    const wides = his.facts.map((fact) => Math.max(...fact.map((word) => measure(word, 1)))), between = Math.min(70, (912 - wides.reduce((a, b) => a + b, 0)) / (wides.length - 1));
    his.facts.reduce((x, [what, value], i) => {
      text(g, what, x, 59, 0, 1, FACT);
      text(g, value, x, 78);
      return x + wides[i] + between;
    }, 24);
    text(g, 'BADGES', 24, 107, 0, 1, FACT);
    if (!his.badges.length) text(g, 'NONE', 134, 107);
    his.badges.reduce((x, { id, name }) => {
      if (BADGE_ART[id]) drawIcon(g, BADGE_ART[id], x, 98, 2);
      text(g, name, x + 40, 107);
      return x + 40 + measure(name, 1) + 24;
    }, 134);
    text(g, 'AWARDS', 24, 137, 0, 1, FACT);
    drawAwards(g, his.awards, 134, 133);
    // Every column as wide as its widest number, and the room that is left shared out.
    // Many awards beside many columns: the pictures overlap a little, like on the game's cards, so the numbers stay apart.
    const all = [table.heads, ...table.rows, table.total], wide = table.heads.map((_, i) => Math.max(...all.map((row) => (Array.isArray(row[i]) ? row[i].reduce((sum, { key }) => sum + awardWide(key), 0) : measure(row[i], 1)))));
    const last = wide.length - 1, pictures = wide[last], room = 904 - wide.reduce((a, b) => a + b, -pictures), squeeze = pictures ? Math.max(0.55, Math.min(1, (room - 11 * last) / pictures)) : 1;
    const gap = Math.min(90, (room - pictures * squeeze) / last);
    const line = (row, y) => {
      let x = 24;
      row.forEach((cell, i) => {
        if (Array.isArray(cell)) cell.reduce((at, { key }) => { drawAward(g, key, at, y - 4); return at + awardWide(key) * squeeze; }, x);
        else text(g, cell, i ? x + wide[i] : x, y, i ? 1 : 0);      // the season starts at the left, numbers end at the right
        x += wide[i] + gap;
      });
    };
    line(table.heads, SEASON_TOP - 26);
    rows.forEach((row, i) => {
      if ((end - rows.length + i) % 2 === 0) { g.fillStyle = PANEL; g.fillRect(12, SEASON_TOP + i * SEASON_LINE - 4, 936, SEASON_LINE); }
      line(row, SEASON_TOP + i * SEASON_LINE);
    });
    const under = SEASON_TOP + rows.length * SEASON_LINE;
    g.fillStyle = RED;
    g.fillRect(12, under - 2, 936, SEASON_LINE + 2);
    line(table.total, under + 3);
    if (his.earlier && rows.length < SEASON_ROWS) text(g, 'EARLIER: SEASONS FROM BEFORE THE MOD KEPT COUNT.', 480, under + 38, 0.5);
    button(g, BACK, RED, '<');
    for (const [box, sign] of PLAYER_ARROWS) button(g, box, RED, sign);
    button(g, perButton(his), per ? RED : BLUE, ['TOTALS', 'PER GAME', `PER ${window.__brb.seasonGames()} GAMES`][per]);
    his.tables.forEach((one, i) => button(g, tableButton(i), one === table ? RED : BLUE, one.title));
    if (away) {
      scrollButton(g, SEASON_UP, -1, seasonAt < away);
      scrollButton(g, SEASON_DOWN, 1, seasonAt > 0);
      const tall = SEASON_ROWS * SEASON_LINE, bar = Math.round(tall * SEASON_ROWS / table.rows.length);
      g.fillStyle = WHITE;
      g.fillRect(940, SEASON_TOP - 4 + Math.round((tall - bar) * (away - seasonAt) / away), 8, bar);
    }
  }
  seasonOpen.addEventListener('click', () => { seasonsUp = true; seasonTable = 0; seasonAt = 0; drawSeasons(); update(); });
  // The wheel, or dragging the list with a finger or the mouse.
  let wheeled = 0, dragFrom = null, dragged = false;
  seasonPage.addEventListener('wheel', (e) => {
    e.preventDefault();
    wheeled += e.deltaY * (e.deltaMode ? 30 : 1);
    const rows = Math.trunc(wheeled / 50);
    if (rows) { wheeled -= rows * 50; scrollSeasons(seasonAt - rows); }
  }, { passive: false });
  seasonPage.addEventListener('pointerdown', (e) => { dragged = false; dragFrom = { y: e.clientY, at: seasonAt }; });
  seasonPage.addEventListener('pointermove', (e) => {
    if (!dragFrom || !e.buttons) return;
    const rows = Math.round((e.clientY - dragFrom.y) * 540 / seasonPage.getBoundingClientRect().height / SEASON_LINE);
    if (rows) dragged = true;
    if (dragged) scrollSeasons(dragFrom.at + rows);
  });
  seasonPage.addEventListener('click', (e) => {
    dragFrom = null;
    if (dragged) { dragged = false; return; }
    const r = seasonPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, his = window.__brb.bySeason();
    if (!his || hit(BACK)) { seasonsUp = false; update(); return; }
    const table = his.tables.findIndex((_, i) => hit(tableButton(i)));
    if (table >= 0) seasonTable = table;
    for (const [box, , x, step] of PLAYER_ARROWS) if (hit(box) && !window.__brb.turnPlayer(step)) tap(x, 37);
    if (hit(perButton(his))) per = (per + 1) % 3;
    if (hit(SEASON_UP)) seasonAt = Math.min(seasonsAway(his), seasonAt + 3);
    else if (hit(SEASON_DOWN)) seasonAt = Math.max(0, seasonAt - 3);
    drawSeasons();
  });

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

  // Next to it in practice: run the same play again, right now.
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
  });

  // Clicks on the mod's screens must not reach the game.
  for (const node of [open, page, pause, redo, pauseMenu, calls, favorite, nextSign, reel, tossPage]) {
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) {
      node.addEventListener(type, (e) => e.stopPropagation());
    }
  }

  // SWITCH, on the roster: the five starters as cards, the bench under them. Drag a player to the spot he should play,
  // or tap him and then the spot. Dropped on the bench, he sits. Only one man can be out of position; he can
  // swap with a starter if that leaves one out of position. The lineup itself is in src/field/45-out-of-position.js.
  const spotOpen = surface(120, 36, 'cursor:pointer;'), SWITCH_AT = [386, 7, 60, 18];
  const spotPage = surface(960, 540, 'cursor:pointer;');
  const spotAt = (i) => [26 + i * 184, 112, 172, 170], actOf = ([x, y, w, h]) => [x + 10, y + h - 54, w - 20, 44];
  const benchAt = (i, many) => { const step = Math.min(184, 920 / many); return [26 + i * step, 322, step - 12, 98]; }, UNDO = [690, 464, 240, 68];
  let spotsUp = false, moving = null, changed = false, note = '';                        // moving: the man who was tapped first. note: why a move didn't work
  let press = null, dropped = false;                                                    // press: the man under the finger, and where it is
  const BENCH_AREA = [0, 290, 960, 140];
  const spotsOf = () => (window.__brb.positions ? window.__brb.positions.now() : null);
  function drawSpotOpen() { const g = spotOpen.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 120, 36); button(g, [0, 0, 120, 36], RED, 'SWITCH'); }
  drawSpotOpen();
  const shorten = (words, wide) => { let out = words; while (out.length > 1 && measure(out, 1) > wide) out = out.slice(0, -1); return out; };
  const starsText = (who) => `${who.stars} STAR${who.stars === 1 ? '' : 'S'}`;
  // What a spot does for a man: the word on its button, or why he can't have it.
  function moveTo(man, i, all) {
    const spot = all.spots[i], out = all.men.find((one) => one.id === all.moved);
    if (!man || spot.id === man.id) return {};
    if (man.out && man.out !== 'BENCHED') return { no: `${man.name} IS ${man.out}.` };
    const who = all.men.find((one) => one.id === spot.id);
    if (out && who && man.now && (man === out || who === out) && (man.home === who.home || man.now === spot.label)) return { act: 'SWAP' };
    const act = spot.who ? 'REPLACE' : 'PLAY HERE';
    if (man.home === spot.label) return man.now === man.home ? { no: `${man.name} ALREADY STARTS AT ${man.home}.` } : { act };
    if (out && out !== man && out !== who) return { no: `ONLY ONE PLAYER CAN BE OUT OF POSITION, AND ${out.name} ALREADY IS.` };
    if (spot.who && !man.spare) return { no: `NO OTHER ${man.home} CAN START FOR ${man.name}, SO HE CAN ONLY FILL AN OPEN SPOT.` };
    return { act };
  }
  function move(man, i, all) {
    const { act, no } = moveTo(man, i, all), P = window.__brb.positions;
    if (act && (act === 'SWAP' ? P.trade(man.id, i) : man.home === all.spots[i].label ? P.start(man.id, i) : P.put(man.id, i))) changed = true;
    else if (act) note = 'THAT MOVE DID NOT WORK.';
    if (no) note = no;
  }
  const canSit = (who, man) => !!who && (!man || who === man);        // BENCH shows until he is about to go somewhere
  function drawSpots() {
    const g = spotPage.getContext('2d'), all = spotsOf();
    if (!all) { spotsUp = false; return; }
    const of = (id) => all.men.find((one) => one.id === id), man = of(moving), out = of(all.moved), bench = all.men.filter((one) => !one.now);
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, 'SWITCH POSITIONS', 480, 19, 0.5, 2);
    const held = press && press.on ? of(press.id) : null, chosen = held || man;
    text(g, note || (chosen ? `${held ? 'DROP' : 'TAP WHERE'} ${chosen.name} ${held ? 'WHERE HE SHOULD PLAY.' : 'SHOULD PLAY.'}` : out ? `${out.name} (${out.home}) NOW PLAYS ${out.now}.` : 'DRAG A PLAYER TO WHERE HE SHOULD PLAY.'), 480, 78, 0.5, 1, note || chosen || out ? YELLOW : WHITE);
    all.spots.forEach((spot, i) => {
      const at = spotAt(i), [x, y, w] = at, who = of(spot.id), action = moveTo(chosen, i, all).act, over = held && within(press, at), middle = x + w / 2;
      box(g, ...at, (who && who === chosen) || (over && action) ? RED : NAVY);
      const own = who && who.switched ? `(${who.home})` : '';
      const side = own ? measure(own, 1) / 2 + 2 : 0;                // both together in the middle
      if (own) text(g, own, middle + measure(spot.label, 2) / 2 - side + 4, y + 22, 0, 1, YELLOW);
      text(g, spot.label, middle - side, y + 14, 0.5, 2, own ? YELLOW : chosen && who !== chosen && !action ? FACT : WHITE);
      text(g, who ? shorten(who.name, w - 16) : 'OPEN', middle, y + 58, 0.5, 1, who ? WHITE : FACT);
      if (who) text(g, starsText(who), middle, y + 84, 0.5, 1, FACT);
      if (action) button(g, actOf(at), RED, action);
      else if (!held && canSit(who, man)) button(g, actOf(at), BLUE, 'BENCH');
    });
    text(g, 'BENCH', 26, 297, 0, 1, FACT);
    if (!bench.length) text(g, 'NOBODY', 120, 297, 0, 1, FACT);
    bench.forEach((one, i) => {
      const at = benchAt(i, bench.length), [x, y, w] = at;
      box(g, ...at, one === chosen ? RED : NAVY);
      text(g, shorten(one.name, w - 16), x + w / 2, y + 10, 0.5, 1, one.fit ? WHITE : FACT);
      text(g, shorten(`${one.home}  ${one.out || starsText(one)}`, w - 8), x + w / 2, y + 32, 0.5, 1, FACT);
      if (one.out === 'BENCHED') button(g, [x + 8, y + 52, w - 16, 38], RED, w > 130 ? 'UNBENCH' : 'PLAY');
    });
    text(g, 'ONLY ONE PLAYER CAN BE OUT OF POSITION.', 480, 436, 0.5);
    button(g, BACK, RED, '<');
    if (out) button(g, UNDO, RED, 'UNDO SWITCH');
    else if (man) button(g, UNDO, BLUE, 'CANCEL');
    if (held) {                                                  // the man in your hand
      const [x, y, w, h] = [press.x - 80, press.y - 35, 160, 70];
      box(g, x, y, w, h, RED);
      text(g, shorten(held.name, w - 16), press.x, y + 12, 0.5, 1, WHITE);
      text(g, `${held.home}  ${starsText(held)}`, press.x, y + 40, 0.5, 1, WHITE);
    }
  }
  const within = (p, [x, y, w, h]) => p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
  const pointAt = (e) => { const r = spotPage.getBoundingClientRect(); return { x: Math.round((e.clientX - r.left) * 960 / r.width), y: Math.round((e.clientY - r.top) * 540 / r.height) }; };
  spotPage.addEventListener('pointerdown', (e) => {
    const p = pointAt(e), all = spotsOf();
    dropped = false;
    press = null;
    if (!all || !e.isPrimary) return;
    const bench = all.men.filter((one) => !one.now), at = all.spots.findIndex((_, i) => within(p, spotAt(i)));
    const id = at >= 0 ? all.spots[at].id : (bench.find((_, i) => within(p, benchAt(i, bench.length))) || {}).id;
    if (all.men.some((one) => one.id === id)) press = { ...p, id, from: p, on: false };
    try { spotPage.setPointerCapture(e.pointerId); } catch (err) { /* a drag past the edge is lost, that's all */ }
  });
  spotPage.addEventListener('pointermove', (e) => {
    if (!press || !e.isPrimary) return;
    Object.assign(press, pointAt(e));
    if (!press.on && Math.hypot(press.x - press.from.x, press.y - press.from.y) < 14) return;
    if (!press.on) { moving = null; note = ''; }
    press.on = true;
    drawSpots();
  });
  spotPage.addEventListener('pointerup', (e) => {
    if (!press || !e.isPrimary) return;
    const p = press, all = spotsOf(), man = all && all.men.find((one) => one.id === p.id);
    press = null;
    if (!p.on) return;                                           // a tap: the click does it
    dropped = true;
    const at = man ? all.spots.findIndex((_, i) => within(p, spotAt(i))) : -1;
    if (at >= 0) move(man, at, all);
    else if (man && man.now && within(p, BENCH_AREA)) changed = window.__brb.positions.bench(man.id, true) || changed;
    drawSpots();
  });
  spotPage.addEventListener('pointercancel', () => { press = null; drawSpots(); });
  spotOpen.addEventListener('click', () => { spotsUp = true; moving = press = null; note = ''; changed = dropped = false; drawSpots(); update(); });
  spotPage.addEventListener('click', (e) => {
    if (dropped) { dropped = false; return; }
    note = '';
    const r = spotPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, all = spotsOf();
    if (!all || hit(BACK)) {
      spotsUp = false;
      if (changed) window.__brb.positions.showRoster();
      update();
      return;
    }
    const bench = all.men.filter((one) => !one.now), at = all.spots.findIndex((_, i) => hit(spotAt(i))), man = all.men.find((one) => one.id === moving);
    const starter = at >= 0 ? all.men.find((one) => one.id === all.spots[at].id) : null;
    const card = bench.findIndex((_, i) => hit(benchAt(i, bench.length))), sub = bench[card];
    if (sub && sub.out === 'BENCHED' && py >= benchAt(card, bench.length)[1] + 50) { changed = window.__brb.positions.bench(sub.id, false) || changed; moving = null; }
    else if (at >= 0 && canSit(starter, man) && hit(actOf(spotAt(at)))) { changed = window.__brb.positions.bench(starter.id, true) || changed; moving = null; }
    else if (hit(UNDO)) { if (all.moved !== null) { window.__brb.positions.reset(); changed = true; } moving = null; }
    else if (at >= 0 && man && starter !== man) { move(man, at, all); moving = null; }
    else {
      const tapped = at >= 0 ? starter : sub;
      if (tapped && (tapped.fit || tapped.out === 'BENCHED')) moving = tapped === man ? null : tapped.id;        // a second tap lets go of him
      else if (tapped) note = `${tapped.name} IS ${tapped.out}.`;
    }
    drawSpots();
  });
  // The joystick on phones and tablets, for MOVE QB without a keyboard. src/qb/40-input.js reads it. It is an element of its own
  // over the game, so the thumb on it never reaches the game: the other thumb aims and throws as usual.
  const STICK_ART = 48, KNOB = 7, REACH = 15, DEAD = 0.25;    // the drawing's size, the knob's radius and how far it goes, in its own pixels. DEAD: a push this small is none
  const stick = surface(STICK_ART, STICK_ART, 'cursor:pointer;opacity:.6;clip-path:circle(50%);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;');
  stick.brbStick = true;
  let thumb = null, push = null, swipe = null, way = null;    // thumb: the finger on it. push: { x, y }, 1 at the edge. swipe: { way, at }, a new direction. way: the direction it is in
  function disc(g, x, y, radius, color) {
    g.fillStyle = color;
    for (let row = -radius; row <= radius; row++) {
      const half = Math.round(Math.sqrt((radius + 0.4) ** 2 - row * row));
      g.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1);
    }
  }
  function drawStick() {
    const g = stick.getContext('2d'), mid = STICK_ART / 2;
    g.clearRect(0, 0, STICK_ART, STICK_ART);
    disc(g, mid, mid, 23, WHITE);
    disc(g, mid, mid, 21, NAVY);
    const x = mid + (push ? push.x * REACH : 0), y = mid + (push ? push.y * REACH : 0);
    disc(g, x, y, KNOB + 1, WHITE);
    disc(g, x, y, KNOB - 1, RED);
  }
  // Which of the four ways a push is. Close to a diagonal it stays what it was, so a shaky thumb is not a new swipe.
  function wayOf({ x, y }) {
    const across = Math.abs(x), along = Math.abs(y);
    if (way && Math.max(across, along) < 1.3 * Math.min(across, along)) return way;
    return along > across ? (y < 0 ? 'up' : 'down') : x < 0 ? 'left' : 'right';
  }
  function pushTo(e) {
    const r = stick.getBoundingClientRect(), reach = r.width * REACH / STICK_ART;
    const x = (e.clientX - r.left - r.width / 2) / reach, y = (e.clientY - r.top - r.height / 2) / reach, far = Math.hypot(x, y);
    push = far < DEAD ? null : { x: x / Math.max(far, 1), y: y / Math.max(far, 1) };
    const now = push && wayOf(push);
    if (now && now !== way) swipe = { way: now, at: performance.now() };
    way = now;
    drawStick();
  }
  function letGo() {
    if (thumb === null) return;
    thumb = push = swipe = way = null;
    drawStick();
  }
  stick.addEventListener('pointerdown', (e) => {
    e.preventDefault();                                // or the browser sends a mouse click after it, which the game hears
    if (thumb !== null) return;
    thumb = e.pointerId;
    try { stick.setPointerCapture(thumb); } catch (err) { /* then it only works inside the circle */ }
    pushTo(e);
  });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === thumb) pushTo(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(type, (e) => { if (e.pointerId === thumb) letGo(); });
  for (const type of ['touchstart', 'contextmenu']) stick.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) stick.addEventListener(type, (e) => e.stopPropagation());
  window.addEventListener('blur', letGo);
  drawStick();
  window.__brb.stick = () => push;
  // A push in a new direction, once, and only while it is fresh: like a key that was just pressed.
  window.__brb.stickSwipe = () => {
    const last = swipe;
    swipe = null;
    return last && performance.now() - last.at < 150 ? last.way : null;
  };
  // Bottom left, under the thumb: beside or below the game where the screen has room, otherwise over its corner.
  function placeStick(canvas, show) {
    const on = BY_TOUCH && show && settings.qbMove === true && !!window.__brb.stickWanted && window.__brb.stickWanted();
    const display = on ? 'block' : 'none';
    if (stick.style.display !== display) stick.style.display = display;
    if (!on) return letGo();
    const r = gameRect(canvas), size = Math.max(110, Math.min(150, r.height * 0.32)), gap = 10;
    const below = innerHeight - r.bottom >= size + 2 * gap;
    const left = Math.max(gap, r.left - size - gap), top = below ? r.bottom + gap : Math.min(r.bottom, innerHeight) - size - gap;
    const spot = [left, top, size].map((v) => `${Math.round(v)}px`);
    if (stick.brbSpot === spot.join()) return;
    stick.brbSpot = spot.join();
    [stick.style.left, stick.style.top, stick.style.width] = spot;
    stick.style.height = spot[2];
  }
  // If the game itself stops on an error, say what it was on the screen, for a screenshot. The page has no easy console.
  let crashNote = null;
  window.addEventListener('error', (e) => {
    const from = String(e.filename || ''), said = String((e.error && (e.error.stack || e.error.message)) || e.message || '');
    if (crashNote || !(/RetroBowl/i.test(from) || /stacktrace|\b_?brb/.test(said + e.message))) return;     // ads throw errors too
    const calls = [...`${e.message} ${said}`.matchAll(/function ?(\w+)\(/g)].map((m) => m[1]).slice(0, 8).join(' < ');
    let sky = null;
    try { sky = window.__brb.sky && window.__brb.sky(); } catch (err) { /* no match */ }
    crashNote = document.createElement('div');
    crashNote.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;background:#8a0000;color:#fff;font:14px monospace;padding:10px;border:2px solid #fff;cursor:pointer;white-space:pre-wrap;word-break:break-word';
    crashNote.textContent = `GAME ERROR. Screenshot this, then refresh. Click to hide.\n${String(e.message || said).slice(0, 260)}\nat ${from.split('/').pop()}:${e.lineno}  ${calls}\nscreen ${room ? room() : '?'}  weather ${JSON.stringify(sky)}  on: ${Object.keys(settings).filter((k) => settings[k] === true).join(' ')}`;
    crashNote.addEventListener('click', () => crashNote.remove());
    document.body.append(crashNote);
  });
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
})();

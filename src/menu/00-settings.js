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

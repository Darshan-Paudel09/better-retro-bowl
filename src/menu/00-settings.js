  if (window.__brb) return;
  const KEY = 'brb.settings';        // the mod's own storage; the game save is never touched
  const FEATURES = [
    ['qbMove', 'KEYS QB', 'MOVE YOUR QB WITH WASD OR THE ARROW KEYS. YOU CAN AIM WHILE MOVING. PAST THE LINE HE CAN NOT THROW.'],
    ['pocket', 'POCKET', 'ON PASS PLAYS THE LINE AND BLOCKING TIGHT ENDS FORM A POCKET YOU CAN STEP UP INTO. EDGE RUSHERS GET PUSHED PAST THE QB. BLOCKERS STAY UP FOR 3.5 SECONDS.'],
    ['runBlock', 'RUN BLOCK', 'AFTER A HANDOFF THE LINEMEN DRIVE DEFENDERS AWAY TO OPEN A LANE. TIGHT ENDS AND RECEIVERS EACH PICK A MAN AND BLOCK HIM TOO. THE LINE BLOCKS BEST, THEN TIGHT ENDS, THEN RECEIVERS.'],
    ['longThrow', 'LONG PASS', 'A FULL DRAG THROWS FARTHER, UP TO ABOUT 50 YARDS WITH A 10 ARM. WEAKER WHILE MOVING BACK OR SIDEWAYS. THE CAMERA SLIDES DOWNFIELD. RECEIVERS USE THE WHOLE END ZONE.'],
    ['plays', 'NEW PLAYS', 'REAL FORMATIONS LIKE TRIPS, BUNCH, EMPTY AND I FORMATION, WITH NEW ROUTES. TIGHT ENDS AND RECEIVERS CAN LINE UP IN THE BACKFIELD. TAP ANYONE WITH A BLUE ROUTE TO HAND OFF. ON THESE PLAYS HE RUNS HIS ROUTE UNTIL YOU STEER. EVERY RECEIVER HAS HIS OWN ROUTE COLOR.'],
    ['myPlays', 'MY PLAYS', 'DRAW UP TO 3 PLAYS OF YOUR OWN IN THE PLAYBOOK AND CALL EACH ONE ONCE PER GAME, BEFORE THE SNAP. PLAY 1 NEEDS A 4 STAR OFFENSIVE COORDINATOR, PLAY 2 A 4 STAR QB, PLAY 3 BOTH AT 5 STARS.'],
    ['legend', 'LEGEND', 'ADDS A LEVEL PAST EXTREME. TURN THIS ON, THEN PICK LEGEND ON THE DIFFICULTY BUTTON. A FASTER, TIGHTER DEFENSE THAT LEARNS: IT DOUBLES YOUR FAVORITE TARGET, JUMPS THE RUN IF YOU RUN A LOT AND CHASES A QB WHO LEAVES THE POCKET.'],
    ['weather', 'WEATHER', 'ACCURATE WEATHER BY CITY AND SEASON, AND IT MATTERS. RAIN: SHORTER, WILDER THROWS, A FEW DROPS, MISSED TACKLES AND DROPPED INTERCEPTIONS. SNOW: BOTH TEAMS SLOW DOWN AND TIRE, AND THE SAME AS RAIN BUT LESS. WIND PUSHES THROWS THE WAY THE ARROW POINTS. WITH DRIVE DIRECTION ON BOTH YOU SWITCH SIDES, SO IT CAN HELP, THEN HURT. HURTS THE OTHER OFFENSE TOO. STARTS NEXT GAME.'],
    ['badges', 'BADGES', 'A 5 STAR PLAYER ON OFFENSE, OR A KICKER, WEARS 1 OF 3 BADGES, AND 2 AT 6 STARS. CHANGE THEM ANY TIME ON HIS PAGE. WITH A TALENT SPOTTER ON OFFENSE, A 5 STAR POTENTIAL PLAYER CAN GO 2 PAST EVERY LIMIT. MAX THEM ALL FOR 6 STARS. HE ALSO RAISES PLAYERS WHO JOIN AFTER HIM. STAMINA PAST 10: HE GETS STRONGER EVERY QUARTER.'],
    ['positions', 'POSITIONS', 'PLAY ONE BACK, TIGHT END OR RECEIVER AT ANOTHER OF THOSE SPOTS. PRESS SWITCH ON THE ROSTER BETWEEN GAMES. WHOEVER HE REPLACES SITS. IF HE WAS A STARTER, THE NEXT MAN AT HIS OWN POSITION STARTS FOR HIM. HE KEEPS HIS OWN RATINGS, SPEED, BADGES AND STATS.'],
    ['bonus', 'BONUS', 'HARDER GAMES PAY MORE: DOUBLE ON EXTREME, TRIPLE ON LEGEND. CC IS THE COACHING CREDITS YOU EARN. FOR THE RETRO BOWL CREDITS, EVERY GAME OF THE SEASON HAS TO BE THAT HARD. XP IS WHAT YOUR PLAYERS AND COORDINATORS LEARN FROM A GAME. PICK ONE OR BOTH.'],
    ['awards', 'AWARDS', 'OPOY, DPOY AND ROTY NO LONGER NEED A DIVISION TITLE. MVP STILL DOES, UNLESS THE SEASON IS RIDICULOUS, LIKE 5000 YARDS AND 40 TOUCHDOWNS FOR A QB. ADDS PRO BOWL, ALL PRO, FIRST AND SECOND TEAM, AND MIP, MOST IMPROVED, FOR A HUGE JUMP FROM THE SEASON BEFORE. A PLAYER NEEDS 13 GAMES. SEE THEM IN THE NEWS AND UNDER BY SEASON.'],
    ['nflOt', 'NFL OT', 'OVERTIME BY THE NFL RULES. CALL THE COIN TOSS. BOTH TEAMS GET THE BALL, EVEN AFTER A TOUCHDOWN. STILL TIED AFTER THAT, THE NEXT SCORE WINS. A SEASON GAME CAN END IN A TIE, A PLAYOFF GAME PLAYS ON.'],
    ['clutch', 'CLUTCH', 'CLOSE GAMES COME DOWN TO YOU. LATE IN THE 4TH AND IN OVERTIME THE OTHER TEAM IS LESS LIKELY TO PUT IT OUT OF REACH OR RUN OUT THE CLOCK. IF YOU LEAD BY ONE SCORE THEY SCORE MORE, BUT LEAVE YOU TIME: ABOUT 45 SECONDS, 35 ON EXTREME, 30 ON LEGEND. HAPPENS ABOUT 2 TIMES IN 3. PICK PLAYOFFS, SEASON OR BOTH.'],
  ];
  const REPLAYS = ['OFF', 'DYNAMIC', 'ALL'];
  const REPLAY_INFO = 'WATCH THE PLAY AGAIN. DYNAMIC SHOWS TOUCHDOWNS, TURNOVERS, 2 POINT CONVERSIONS, BIG KICKS AND GAINS OVER 20 YARDS. IT LOOPS UNTIL YOU CLICK OR PRESS NEXT. HOLD FOR SLOW MOTION. DRAG LEFT OR RIGHT TO REWIND OR SPEED UP. PRESS FAVORITE TO KEEP IT IN HIGHLIGHTS.';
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
  const CAREER_KEY = 'brb.badges';
  let careers = {};
  try { careers = JSON.parse(localStorage.getItem(CAREER_KEY)) || {}; } catch (e) { /* start clean */ }
  const tidy = (c) => (c && typeof c === 'object' && Array.isArray(c.badges) ? { badges: c.badges.filter((b) => typeof b === 'string').map((b) => ({ sticky: 'moss', seal: 'wreck' }[b] || b)).slice(0, 2) } : null);
  for (const id of Object.keys(careers)) { careers[id] = tidy(careers[id]); if (!careers[id]) delete careers[id]; }
  window.__brb.careers = () => careers;
  window.__brb.keepCareer = (id, career) => {
    careers[id] = tidy(career);
    try { localStorage.setItem(CAREER_KEY, JSON.stringify(careers)); } catch (err) { console.warn('[brb] could not save badges', err); }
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
  // Careers with cheats switched on, and how many games each had played. Nothing ever takes one off this list.
  const CHEAT_KEY = 'brb.cheats';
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

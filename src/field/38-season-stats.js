
  // BY SEASON: a player's stats one season at a time. The game only keeps his current season and his career, so after every
  // game the mod writes down his season so far, in its own storage. Drawn by src/menu/78-season-stats.js.
  // The order is how a season is stored: add new ones at the end.
  const STAT_KEYS = [
    'attempts', 'complete', 'yards', 'longest', 'touchdowns', 'fumbles', 'int', 'sacks', 'tackles', 'rush_attempts', 'rush_yards', 'rush_longest',
    'rush_touchdowns', 'return_attempts', 'return_yards', 'return_longest', 'return_tds', 'attempts_XP', 'complete_XP',
  ];
  const AWARDS = [['rings', 'RING'], ['mvp', 'MVP'], ['opoy', 'OPOY'], ['dpoy', 'DPOY'], ['roty', 'ROTY'], ['rbmvp', 'RBMVP'], ['pro_bowl', 'PRO BOWL'], ['all_pro', 'ALL PRO']];       // the last two: 47-better-awards.js
  const rate = (part, all, digits, times = 1) => (all ? (part * times / all).toFixed(digits) : '-');
  // The tables: a heading, and what goes under it.
  const TABLES = {
    PASSING: [['ATT', (s) => s.attempts], ['CMP', (s) => s.complete], ['PCT', (s) => rate(s.complete, s.attempts, 0, 100)], ['YDS', (s) => s.yards], ['AVG', (s) => rate(s.yards, s.complete, 1)],     // for each completion, like the game
      ['TD', (s) => s.touchdowns], ['INT', (s) => s.int], ['LNG', (s) => s.longest], ['SCK', (s) => s.sacks]],
    RUSHING: [['ATT', (s) => s.rush_attempts], ['YDS', (s) => s.rush_yards], ['AVG', (s) => rate(s.rush_yards, s.rush_attempts, 1)], ['TD', (s) => s.rush_touchdowns], ['LNG', (s) => s.rush_longest], ['FUM', (s) => s.fumbles]],
    RECEIVING: [['REC', (s) => s.attempts], ['YDS', (s) => s.yards], ['AVG', (s) => rate(s.yards, s.attempts, 1)], ['TD', (s) => s.touchdowns], ['LNG', (s) => s.longest], ['FUM', (s) => s.fumbles]],
    RETURNS: [['RET', (s) => s.return_attempts], ['YDS', (s) => s.return_yards], ['AVG', (s) => rate(s.return_yards, s.return_attempts, 1)], ['TD', (s) => s.return_tds], ['LNG', (s) => s.return_longest]],
    KICKING: [['FGA', (s) => s.attempts], ['FGM', (s) => s.complete], ['PCT', (s) => rate(s.complete, s.attempts, 0, 100)], ['LNG', (s) => s.longest], ['XPA', (s) => s.attempts_XP], ['XPM', (s) => s.complete_XP]],
    BLOCKING: [['BLOCKS', (s) => s.tackles]],
    DEFENSE: [['TCK', (s) => s.tackles], ['SCK', (s) => s.sacks], ['INT', (s) => s.int], ['FF', (s) => s.fumbles]],
  };
  const NOT_PER_GAME = ['PCT', 'AVG', 'LNG'];
  const TABLES_OF = { 1: ['PASSING', 'RUSHING'], 2: ['RUSHING', 'RECEIVING', 'RETURNS'], 3: ['RECEIVING', 'RUSHING', 'RETURNS'], 4: ['RECEIVING', 'RUSHING', 'RETURNS'], 5: ['BLOCKING'], 10: ['KICKING'] };

  const POSITIONS = { 1: 'QB', 2: 'RB', 3: 'TE', 4: 'WR', 5: 'OL', 6: 'DL', 7: 'LB', 8: 'DB', 9: 'DB', 10: 'K' };

  function installSeasonStats(N, hooks, team) {
    const mod = window.__brb, over = hooks.gameOver && window[hooks.gameOver];
    if (!mod || !mod.seasons || !over || !team.read || !hooks.at || typeof N.hoflist !== 'string') { console.warn('[brb] BY SEASON not available: player records not found'); return; }
    const number = (map, key) => Number(window[team.read](map, key)) || 0;
    const idOf = (map) => ['randnum', 'position', 'skin'].map((key) => window[team.read](map, key)).join('|');       // his number for life, as for badges
    const statsOf = (map, kind) => STAT_KEYS.map((key) => Math.round(number(map, kind + key)));
    const awardsOf = (map) => AWARDS.map(([key]) => number(map, key));
    const famous = (game) => {
      const out = [];
      for (let i = 0; i < 200; i++) {
        let map;
        try { map = window[hooks.at](game[N.hoflist], i); } catch (e) { break; }
        if (!(map >= 0)) break;
        out.push(map);
      }
      return out;
    };
    // This season's row. had: the awards he came into it with, so a new one can be put next to the season he won it in.
    const writeDown = (rows, map, year) => {
      const kept = rows.filter((row) => row.year < year), now = rows.find((row) => row.year === year);        // later ones are from a save that was put back
      if (number(map, 'season_games') > 0) kept.push({ year, age: number(map, 'age'), games: number(map, 'season_games'), had: now ? now.had : awardsOf(map), stats: statsOf(map, 'season_') });
      return kept;
    };
    const record = (roster) => {
      const game = hooks.game(), career = mod.careerNow();
      if (!game || !career || mod.practice.active) return;
      const year = Number(game[N.year]), players = { ...mod.seasons(career) };
      for (const map of roster) players[idOf(map)] = writeDown(players[idOf(map)] || [], map, year);
      const here = new Set([...hooks.team(), ...famous(game)].map(idOf));
      for (const [id, rows] of Object.entries(players)) if (!rows.length || (!here.has(id) && rows[rows.length - 1].year < year - 1)) delete players[id];    // gone for good
      mod.keepSeasons(career, players);
    };
    window[hooks.gameOver] = function () {
      const result = over.apply(this, arguments);
      hooks.safe(() => record(hooks.team()));
      return result;
    };

    // To the next player (1) or the one before (-1), like the arrows of the game's own page, but without the wait for a click.
    mod.turnPlayer = (step) => {
      const game = hooks.game(), turn = hooks[step > 0 ? 'nextPlayer' : 'lastPlayer'];
      if (!turn || !hooks.team().includes(game[N.player_profile])) return false;
      window[turn](game, game);
      return true;
    };
    // The facts above the table: [what, how much].
    const factsOf = (map, mine, season) => {
      const me = {}, stars = (name) => (name && window[name] ? String(window[name](me, me, map) / 2) : '-');
      const facts = [['AGE', number(map, 'age')], ['SEASON', season], ['RATING', stars(team.stars)]];
      if (mine) facts.push(['POTENTIAL', stars(hooks.potentialStars)], ['LEVEL', number(map, 'xp_level')], ['CONTRACT', `$${number(map, 'salary')}M (${number(map, 'contract')}Y)`], ['CONDITION', `${Math.round(number(map, 'condition'))}%`]);
      return facts.map(([what, value]) => [what, String(value)]);
    };
    // For the page: the player who is open, or null. per: 0 for totals, or what he did for this many games.
    mod.seasonGames = () => (Number(hooks.game()[N.last_week_regular]) || 18) - 1;     // a week each, and one off
    mod.bySeason = (per) => {
      try {
        const game = hooks.game(), map = game ? game[N.player_profile] : -1, career = mod.careerNow();
        if (!(map >= 0) || !career) return null;
        const id = idOf(map), mine = hooks.team().includes(map);
        const rows = mine && !mod.practice.active ? writeDown((mod.seasons(career)[id] || []), map, Number(game[N.year])) : mod.seasons(career)[id] || [];
        const named = (values) => Object.fromEntries(STAT_KEYS.map((key, i) => [key, values[i] || 0]));
        const total = named(statsOf(map, 'career_')), games = number(map, 'career_games'), awards = awardsOf(map);
        const won = (from, to) => AWARDS.map(([, name], i) => [name, to[i] - (from[i] || 0)]).filter(([, n]) => n > 0).map(([name, n]) => (n > 1 ? `${n} ${name}` : name)).join(' ');
        const missing = games - rows.reduce((n, row) => n + row.games, 0);
        // His first year here, after as many as it takes to play the games from before.
        const first = rows.length ? rows[0].year - Math.ceil(Math.max(0, missing) / mod.seasonGames()) : 0, began = Number(game[N.start_year]) || 2022;
        const lines = rows.map((row, i) => ({ name: `${row.year - first + 1} (${began + row.year})`, age: row.age, games: row.games, stats: named(row.stats), won: won(row.had, i + 1 < rows.length ? rows[i + 1].had : awards).replace(/PRO BOWL ALL PRO|ALL PRO/, 'AP').replace('PRO BOWL', 'PB') }));      // little room in a row
        if (missing > 0) {                                      // from before the mod kept count: the rest of his career in one row
          const rest = { ...total };
          for (const line of lines) for (const key of STAT_KEYS) rest[key] = /longest/.test(key) ? -1 : Math.max(0, rest[key] - line.stats[key]);
          if (!lines.length) for (const key of STAT_KEYS) rest[key] = total[key];
          lines.unshift({ name: 'EARLIER', age: '-', games: missing, stats: rest, won: '' });      // his awards from then are in the line above the table
        }
        const season = rows.length ? rows[rows.length - 1].year - first + 1 : Math.max(1, Math.ceil(missing / mod.seasonGames()));
        const badges = mod.badges && mod.badges.profile(), worn = badges ? badges.list.filter(([badge]) => badges.picked.includes(badge)).map(([, badge]) => badge) : [];
        const position = number(map, 'position'), tables = TABLES_OF[position] || ['DEFENSE', 'RETURNS'];
        const cells = (line, table) => [line.name, line.age, per || line.games, ...TABLES[table].map(([head, of]) => {
          const v = of(line.stats);
          return v === -1 ? '-' : per && !NOT_PER_GAME.includes(head) ? rate(v, line.games, per === 1 ? 1 : 0, per) : v;
        }), line.won].map(String);
        return {
          facts: factsOf(map, mine, season), badges: worn.join(', ') || 'NONE', awards: won(AWARDS.map(() => 0), awards) || 'NONE',
          id, name: `${POSITIONS[position] || ''} - ${window[team.read](map, 'fname')} ${window[team.read](map, 'lname')}`.toUpperCase(), earlier: missing > 0,
          tables: tables.map((table) => ({
            title: table, heads: ['YEAR', 'AGE', 'G', ...TABLES[table].map(([head]) => head), ''], rows: lines.map((line) => cells(line, table)),
            total: cells({ name: 'CAREER', age: '', games, stats: total, won: '' }, table),
          })),
        };
      } catch (e) { return null; }
    };
  }

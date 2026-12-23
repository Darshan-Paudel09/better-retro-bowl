  // BY SEASON: a page with a player's stats one season to a row, opened from his stats page, on the roster and in the hall
  // of fame. What is in it comes from src/field/38-season-stats.js.
  const seasonOpen = surface(210, 32, 'cursor:pointer;');
  const seasonPage = surface(960, 540, 'cursor:pointer;');
  const SEASON_ROWS = 11, SEASON_TOP = 104, SEASON_LINE = 27;
  const SEASON_BACK = [780, 464, 68, 68], SEASON_NEXT = [872, 464, 68, 68], PER = [586, 464, 186, 68];
  // The game's own arrows to the player before and after, and where they are on its page underneath.
  const PLAYER_ARROWS = [[[16, 10, 56, 44], '<', 26], [[888, 10, 56, 44], '>', 933]];
  const tableButton = (i) => [98 + i * 162, 464, 158, 68];
  let per = 0, seasonsUp = false, seasonTable = 0, seasonAt = 0, seasonOf = '';     // seasonAt: which page of seasons, 0 is the latest
  function drawSeasonOpen() { const g = seasonOpen.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 210, 32); button(g, [0, 0, 210, 32], RED, 'BY SEASON'); }
  drawSeasonOpen();
  function drawSeasons() {
    const g = seasonPage.getContext('2d'), his = window.__brb.bySeason([0, 1, window.__brb.seasonGames()][per]);
    if (!his) { seasonsUp = false; return; }
    if (his.id !== seasonOf) { seasonOf = his.id; seasonTable = 0; seasonAt = 0; }
    const table = his.tables[seasonTable] || his.tables[0], sheets = Math.max(1, Math.ceil(table.rows.length / SEASON_ROWS));
    seasonAt = Math.min(seasonAt, sheets - 1);
    const end = table.rows.length - seasonAt * SEASON_ROWS, rows = table.rows.slice(Math.max(0, end - SEASON_ROWS), end);
    g.imageSmoothingEnabled = false;
    g.fillStyle = BLUE;
    g.fillRect(0, 0, 960, 540);
    text(g, his.name, 480, 19, 0.5, 2);
    // Every column as wide as its widest number, and the room that is left shared out.
    const all = [table.heads, ...table.rows, table.total], wide = table.heads.map((_, i) => Math.max(...all.map((row) => measure(row[i], 1))));
    const gap = Math.min(44, (912 - wide.reduce((a, b) => a + b, 0)) / (wide.length - 1));
    const line = (row, y) => {
      let x = 24;
      row.forEach((cell, i) => {
        const last = i === row.length - 1;                     // the season and the awards start at the left, numbers end at the right
        text(g, cell, i && !last ? x + wide[i] : x, y, i && !last ? 1 : 0);
        x += wide[i] + gap;
      });
    };
    line(table.heads, SEASON_TOP - 26);
    rows.forEach((row, i) => {
      if (i % 2 === 0) { g.fillStyle = PANEL; g.fillRect(12, SEASON_TOP + i * SEASON_LINE - 4, 936, SEASON_LINE); }
      line(row, SEASON_TOP + i * SEASON_LINE);
    });
    const under = SEASON_TOP + rows.length * SEASON_LINE;
    g.fillStyle = RED;
    g.fillRect(12, under - 2, 936, SEASON_LINE + 2);
    line(table.total, under + 3);
    if (his.earlier && rows.length < SEASON_ROWS) text(g, 'EARLIER: SEASONS FROM BEFORE THE MOD KEPT COUNT.', 480, under + 38, 0.5);
    button(g, BACK, RED, '<');
    for (const [box, sign] of PLAYER_ARROWS) button(g, box, RED, sign);
    button(g, PER, per ? RED : BLUE, ['TOTALS', 'PER GAME', `PER ${window.__brb.seasonGames()} GAMES`][per]);
    his.tables.forEach((one, i) => button(g, tableButton(i), one === table ? RED : BLUE, one.title));
    if (seasonAt < sheets - 1) button(g, SEASON_BACK, RED, '<');
    if (seasonAt > 0) button(g, SEASON_NEXT, RED, '>');
  }
  seasonOpen.addEventListener('click', () => { seasonsUp = true; seasonTable = 0; seasonAt = 0; drawSeasons(); update(); });
  seasonPage.addEventListener('click', (e) => {
    const r = seasonPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h, his = window.__brb.bySeason();
    if (!his || hit(BACK)) { seasonsUp = false; update(); return; }
    const table = his.tables.findIndex((_, i) => hit(tableButton(i))), sheets = Math.ceil(his.tables[0].rows.length / SEASON_ROWS);
    if (table >= 0) seasonTable = table;
    for (const [box, , x] of PLAYER_ARROWS) if (hit(box)) tap(x, 37);
    if (hit(PER)) per = (per + 1) % 3;
    if (hit(SEASON_BACK) && seasonAt < sheets - 1) seasonAt++;
    else if (hit(SEASON_NEXT) && seasonAt > 0) seasonAt--;
    drawSeasons();
  });


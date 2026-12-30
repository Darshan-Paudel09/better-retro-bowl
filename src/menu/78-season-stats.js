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


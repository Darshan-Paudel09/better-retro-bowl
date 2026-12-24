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

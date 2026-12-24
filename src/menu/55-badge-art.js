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
  // The awards under BY SEASON, 12 by 12.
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
  };
  function drawIcon(g, rows, x, y, size) {
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (PAINT[row[c]]) { g.fillStyle = PAINT[row[c]]; g.fillRect(x + c * size, y + r * size, size, size); }
    });
  }
  // The same pictures for the game to draw: runs of one colour, [x, y, length, colour as blue, green, red].
  const artRuns = {};
  window.__brb.badgeArt = (id) => {
    if (!artRuns[id]) artRuns[id] = (BADGE_ART[id] || []).flatMap((row, y) => [...row.matchAll(/([^.])\1*/g)].map((m) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(PAINT[m[1]].slice(i, i + 2), 16));
      return [m.index, y, m[0].length, b * 65536 + g * 256 + r];
    }));
    return artRuns[id];
  };

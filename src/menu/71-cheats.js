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
      ['EXPORT SAVES YOUR PLAYERS AND THEIR BADGES', 'TO A FILE. IMPORT PUTS THE PLAYERS FROM A', 'FILE ON THIS TEAM, IN PLACE OF YOURS.'].forEach((line, i) => text(g, line, 480, 120 + i * 34, 0.5));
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

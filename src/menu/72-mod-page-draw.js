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

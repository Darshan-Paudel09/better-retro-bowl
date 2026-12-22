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

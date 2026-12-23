  // The coin toss before NFL overtime. The game stands still (gated, in 80-pause.js) until it is settled.
  // The field code calls __brb.coinToss(done), and gets done(true) if you kick off, done(false) if you get the ball first.
  const FLIP_TIME = 1700, TURNS = 6;                    // ms in the air, and half turns
  const LEFT = [300, 380, 172, 68], RIGHT = [492, 380, 172, 68], MIDDLE = [396, 380, 172, 68], COIN = 9;   // COIN: its radius, in blocks
  const tossPage = surface(960, 540, 'cursor:pointer;');
  let toss = null;                                      // { done, step: 'call' | 'flip' | 'won' | 'lost', call, side, youKick }
  function drawCoin(g, x, y, side, squash) {
    const block = 6, wide = Math.abs(squash);
    for (let row = -COIN; row <= COIN; row++) {
      const half = Math.round(Math.sqrt((COIN + 0.4) ** 2 - row * row) * wide);
      const inner = Math.abs(row) > COIN - 2 ? -1 : Math.round(Math.sqrt((COIN - 1.6) ** 2 - row * row) * wide);
      g.fillStyle = '#a87808';
      g.fillRect(x - half * block, y + row * block, Math.max(2 * half, 1) * block, block);
      g.fillStyle = '#f8c830';
      if (inner > 0) g.fillRect(x - inner * block, y + row * block, 2 * inner * block, block);
    }
    if (wide > 0.6) text(g, side[0], x, y - 11, 0.5, 2, '#7a5200');
  }
  function drawToss(up = 0, squash = 1) {
    const g = tossPage.getContext('2d'), { step, call, side, youKick } = toss;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 960, 540);
    g.fillStyle = 'rgba(0,0,0,.65)';
    g.fillRect(0, 0, 960, 540);
    button(g, [200, 60, 560, 412], BLUE);
    text(g, 'OVERTIME COIN TOSS', 482, 84, 0.5);
    drawCoin(g, 482, 205 - up, up ? (squash > 0 ? 'HEADS' : 'TAILS') : side || 'HEADS', squash);
    const say = (first, second) => { text(g, first, 482, 294, 0.5); text(g, second, 482, 328, 0.5); };
    if (step === 'call') { say('CALL THE TOSS.', 'BOTH TEAMS WILL GET THE BALL.'); button(g, LEFT, RED, 'HEADS'); button(g, RIGHT, RED, 'TAILS'); }
    if (step === 'flip') say(`YOU CALLED ${call}.`, '');
    if (step === 'won') { say(`${side}! YOU WON THE TOSS.`, 'WHAT DO YOU WANT TO DO?'); button(g, LEFT, RED, 'RECEIVE'); button(g, RIGHT, RED, 'KICK'); }
    if (step === 'lost') { say(`${side}! YOU LOST THE TOSS.`, youKick ? 'THEY WANT THE BALL FIRST.' : 'THEY KICK. YOUR BALL FIRST.'); button(g, MIDDLE, RED, 'OK'); }
  }
  function flip(call) {
    const started = performance.now();
    toss.step = 'flip';
    toss.call = call;
    toss.side = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
    const landsOn = toss.side === 'HEADS' ? 1 : -1;     // the turns are even, so it ends the way it starts
    (function fly() {
      const t = Math.min((performance.now() - started) / FLIP_TIME, 1);
      if (t < 1) { drawToss(1 + Math.sin(t * Math.PI) * 45, landsOn * Math.cos(t * TURNS * Math.PI)); nextFrame(fly); return; }
      toss.step = toss.side === call ? 'won' : 'lost';
      if (toss.step === 'lost') toss.youKick = Math.random() < 0.5;       // the other team picks
      drawToss();
    })();
  }
  function endToss(youKick) {
    const { done } = toss;
    toss = null;
    update();
    try { done(youKick); } finally { held.splice(0).forEach(nextFrame); }
  }
  window.__brb.coinToss = (done) => { toss = { done, step: 'call' }; gateFrames(); drawToss(); update(); };
  tossPage.addEventListener('click', (e) => {
    if (!toss) return;
    const r = tossPage.getBoundingClientRect(), px = (e.clientX - r.left) * 960 / r.width, py = (e.clientY - r.top) * 540 / r.height;
    const hit = ([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h;
    if (toss.step === 'call') { if (hit(LEFT)) flip('HEADS'); else if (hit(RIGHT)) flip('TAILS'); }
    else if (toss.step === 'won') { if (hit(LEFT)) endToss(false); else if (hit(RIGHT)) endToss(true); }
    else if (toss.step === 'lost' && hit(MIDDLE)) endToss(toss.youKick);
  });

  // The joystick on phones and tablets, for MOVE QB without a keyboard. src/qb/40-input.js reads it. It is an element of its own
  // over the game, so the thumb on it never reaches the game: the other thumb aims and throws as usual.
  const BY_TOUCH = matchMedia('(pointer: coarse)').matches;   // the main pointer is a finger. Not so on a laptop with a touch screen
  const STICK_ART = 48, KNOB = 7, REACH = 15, DEAD = 0.25;    // the drawing's size, the knob's radius and how far it goes, in its own pixels. DEAD: a push this small is none
  const stick = surface(STICK_ART, STICK_ART, 'cursor:pointer;opacity:.6;clip-path:circle(50%);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;');
  stick.brbStick = true;
  let thumb = null, push = null, swipe = null, way = null;    // thumb: the finger on it. push: { x, y }, 1 at the edge. swipe: { way, at }, a new direction. way: the direction it is in
  function disc(g, x, y, radius, color) {
    g.fillStyle = color;
    for (let row = -radius; row <= radius; row++) {
      const half = Math.round(Math.sqrt((radius + 0.4) ** 2 - row * row));
      g.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1);
    }
  }
  function drawStick() {
    const g = stick.getContext('2d'), mid = STICK_ART / 2;
    g.clearRect(0, 0, STICK_ART, STICK_ART);
    disc(g, mid, mid, 23, WHITE);
    disc(g, mid, mid, 21, NAVY);
    const x = mid + (push ? push.x * REACH : 0), y = mid + (push ? push.y * REACH : 0);
    disc(g, x, y, KNOB + 1, WHITE);
    disc(g, x, y, KNOB - 1, RED);
  }
  // Which of the four ways a push is. Close to a diagonal it stays what it was, so a shaky thumb is not a new swipe.
  function wayOf({ x, y }) {
    const across = Math.abs(x), along = Math.abs(y);
    if (way && Math.max(across, along) < 1.3 * Math.min(across, along)) return way;
    return along > across ? (y < 0 ? 'up' : 'down') : x < 0 ? 'left' : 'right';
  }
  function pushTo(e) {
    const r = stick.getBoundingClientRect(), reach = r.width * REACH / STICK_ART;
    const x = (e.clientX - r.left - r.width / 2) / reach, y = (e.clientY - r.top - r.height / 2) / reach, far = Math.hypot(x, y);
    push = far < DEAD ? null : { x: x / Math.max(far, 1), y: y / Math.max(far, 1) };
    const now = push && wayOf(push);
    if (now && now !== way) swipe = { way: now, at: performance.now() };
    way = now;
    drawStick();
  }
  function letGo() {
    if (thumb === null) return;
    thumb = push = swipe = way = null;
    drawStick();
  }
  stick.addEventListener('pointerdown', (e) => {
    e.preventDefault();                                // or the browser sends a mouse click after it, which the game hears
    if (thumb !== null) return;
    thumb = e.pointerId;
    try { stick.setPointerCapture(thumb); } catch (err) { /* then it only works inside the circle */ }
    pushTo(e);
  });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === thumb) pushTo(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(type, (e) => { if (e.pointerId === thumb) letGo(); });
  for (const type of ['touchstart', 'contextmenu']) stick.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']) stick.addEventListener(type, (e) => e.stopPropagation());
  window.addEventListener('blur', letGo);
  drawStick();
  window.__brb.stick = () => push;
  // A push in a new direction, once, and only while it is fresh: like a key that was just pressed.
  window.__brb.stickSwipe = () => {
    const last = swipe;
    swipe = null;
    return last && performance.now() - last.at < 150 ? last.way : null;
  };
  // Bottom left, under the thumb: beside or below the game where the screen has room, otherwise over its corner.
  function placeStick(canvas, show) {
    const on = BY_TOUCH && show && settings.qbMove === true && !!window.__brb.stickWanted && window.__brb.stickWanted();
    const display = on ? 'block' : 'none';
    if (stick.style.display !== display) stick.style.display = display;
    if (!on) return letGo();
    const r = gameRect(canvas), size = Math.max(110, Math.min(150, r.height * 0.32)), gap = 10;
    const below = innerHeight - r.bottom >= size + 2 * gap;
    const left = Math.max(gap, r.left - size - gap), top = below ? r.bottom + gap : Math.min(r.bottom, innerHeight) - size - gap;
    const spot = [left, top, size].map((v) => `${Math.round(v)}px`);
    if (stick.brbSpot === spot.join()) return;
    stick.brbSpot = spot.join();
    [stick.style.left, stick.style.top, stick.style.width] = spot;
    stick.style.height = spot[2];
  }

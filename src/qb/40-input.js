  // ===== input =====================================================================
  const KEYS = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  };
  const held = { up: false, down: false, left: false, right: false };
  const setKey = (down) => (e) => { const k = KEYS[e.code]; if (k) held[k] = down; };

  // The aiming drag is often still held when the QB crosses the line. The game would read its release
  // as a swipe, and since the camera moves with the QB, as a forward one: a dive. Ignore that drag
  // until shortly after its release; a new press counts as usual.
  const pointer = {
    down: false, stale: false, releasedAt: 0,
    press() { this.down = true; this.stale = false; },
    release() { this.down = false; this.releasedAt = performance.now(); },
    ignoreDrag() { if (this.down) this.stale = true; },
    isStale() {
      if (this.stale && !this.down && performance.now() - this.releasedAt > 150) this.stale = false;
      return this.stale;
    },
  };

  // The joystick on phones and tablets (src/menu/81-joystick.js). Fingers on it are not drags on the game.
  const brb = () => window.__brb || {};
  const onStick = (e) => !!(e.target && e.target.brbStick);
  const stickPush = () => (brb().stick ? brb().stick() : null);

  // GML direction in degrees (0 = right, 90 = up), or null when no key is held and the joystick is let go.
  function inputDirection() {
    const dx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    const dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
    const by = dx || dy ? { x: dx, y: dy } : stickPush();
    return by ? Math.atan2(-by.y, by.x) * 180 / Math.PI : null;
  }

  // On a kick the game gives the kicker the quarterback's position. Leave him alone.
  const isKick = (self) => !!N.kicking && !!inst(self, H.controllerId)[N.kicking];
  const holdingForward = (qb) => (inst(qb, H.controllerId)[N.drivedir] === 1 ? held.right && !held.left : held.left && !held.right);

  // When the joystick is up: your quarterback is lined up, or the play is on. Not for kicks, or between plays.
  if (window.__brb) window.__brb.stickWanted = () => safely(() => {
    if (!N) return false;
    const ball = ballOf(null), state = ball ? ball[N.state] : -1;
    if (state === STATE_LINED_UP) {
      const holder = ball[N.holder], qb = holder > 0 || (holder && typeof holder === 'object') ? inst(null, holder) : null;
      return !!qb && qb[N.position] === POS_QB && !isKick(null);
    }
    return [STATE_SNAPPED, STATE_AIMING, STATE_THROWN, STATE_CARRIED].includes(state) && !isKick(null);
  }, false);

  // Past the line a push is the game's own swipe: up or down sidesteps, back is a stutter step. Forward does nothing, because
  // that is a dive and he runs forward by himself. A dive is still a swipe on the field.
  function stickToSwipe(self) {
    const way = brb().stickSwipe ? brb().stickSwipe() : null;
    if (!way) return;
    if (way === 'up' || way === 'down') H.gml[N.flickVelY] = way === 'up' ? -2 : 2;
    else {
      const side = way === 'left' ? -1 : 1;
      if (!N.facing || self[N.facing] !== -side) return;
      H.gml[N.flickVelX] = 2 * side;
    }
    brb().swipedAt = performance.now();
  }


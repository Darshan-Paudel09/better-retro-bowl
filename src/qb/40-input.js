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

  // GML direction in degrees (0 = right, 90 = up), or null when no key is held.
  function inputDirection() {
    const dx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    const dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
    return dx || dy ? Math.atan2(-dy, dx) * 180 / Math.PI : null;
  }

  // On a kick the game gives the kicker the quarterback's position. Leave him alone.
  const isKick = (self) => !!N.kicking && !!inst(self, H.controllerId)[N.kicking];
  const holdingForward = (qb) => (inst(qb, H.controllerId)[N.drivedir] === 1 ? held.right && !held.left : held.left && !held.right);


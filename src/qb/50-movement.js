  // ===== movement ==================================================================
  const manual = { vx: 0, vy: 0 };
  const resetManual = () => { manual.vx = 0; manual.vy = 0; };

  // Same model as the game's physics: v += dir * accel (vertical 75%), v *= 0.94.
  // Returns the distance moved this tick, hypot(dx, dy).
  function moveManually(qb, dir, accel) {
    const rad = dir * Math.PI / 180;
    manual.vx = (manual.vx + Math.cos(rad) * accel) * DAMPING;
    manual.vy = (manual.vy - Math.sin(rad) * accel * VERTICAL) * DAMPING;
    qb.x += manual.vx;
    qb.y += manual.vy;
    return Math.hypot(manual.vx, manual.vy);
  }

  // Distance-based stamina: accel decays with distance relative to current top speed
  // (incl. boost), matching the game's per-tick rate at full speed; never below the floor.
  function fatigue(accel, distance, stamina, boost) {
    if (accel <= ACCEL_FLOOR) return accel;
    const effort = Math.min(distance / (accel * boost / (1 - DAMPING)), 1);
    return Math.max(ACCEL_FLOOR, accel * (1 - fatiguePerFrame(stamina || 5) * effort));
  }


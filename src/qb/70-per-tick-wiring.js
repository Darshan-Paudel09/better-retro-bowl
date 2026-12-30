  // ===== per-tick wiring ===========================================================
  let lastLoggedPlay = null;

  // The game picks a runner's sprite with "if he holds the ball, A, else B". Reading A up front means
  // the very first play animates right, before anyone has carried the ball.
  function findRunSprite() {
    const set = `\\.${N.sprite_index} = `;
    const pick = new RegExp(`\\.${N.holder}\\b[^=]{0,80}${set}(\\d+)\\b[^=]{0,60}else[^=]{0,60}${set}\\d+\\b[^=]{0,60}\\.${N.image_index} = 0\\b[^=]{0,60}= min\\(`);
    for (const key of globalKeys()) {
      const fn = read(window, key);
      if (typeof fn !== 'function' || fn.length !== 3) continue;
      const m = pick.exec(source(fn));
      if (m) return Number(m[1]);
    }
    return null;                                           // learnRunSprite finds it during play
  }

  function learnRunSprite(self, ball) {
    if (runSprite === null && self[N.anim] === ANIM_RUN && holds(ball, self)) {
      runSprite = self[N.sprite_index];
      debug('learned run-cycle sprite', runSprite);
    }
  }

  // No key, or a runner past the line: the game's movement, steering and fatigue run untouched;
  // only the render clock follows a scrambling QB.
  function passThrough(self, ball, original, args, thisArg) {
    resetManual();
    const result = original.apply(thisArg, args);
    safely(() => {
      if (ball[N.state] === STATE_CARRIED && self[N.anim] === ANIM_RUN) {
        runCycle.tick(self, Math.hypot(self[N.hspeed], self[N.vspeed]), self[N.hspeed], performance.now());
      } else {
        runCycle.pause();
      }
    });
    return result;
  }

  // From under center the game runs the QB along a dropback route, and would pull him back onto it
  // as soon as the keys are released. Steering him cancels the route, as in shotgun, which has none.
  // Waits for the run sprite: without a route he goes straight to the stance, where drawing needs it.
  function cancelDropback(self, ball) {
    if (N.my_route && ball[N.state] === STATE_AIMING && runSprite !== null) self[N.my_route] = NO_ROUTE;
  }

  // Key held: steer through the game's physics (manual move in the stance), scramble boost,
  // distance-based stamina, line-of-scrimmage rule.
  function keyControl(self, ball, dir, original, args, thisArg) {
    const boost = ball[N.state] === STATE_CARRIED ? CONFIG.scrambleBoost : 1;
    const accel = self[N.my_accel];
    if (window.__brb) window.__brb.steeredAt = performance.now();   // a throw is weaker while the player steers him back
    safely(() => { cancelDropback(self, ball); self[N.jdir] = dir; self[N.jforce] = boost; });

    const result = original.apply(thisArg, args);

    safely(() => {
      const now = performance.now();
      let distance = 0;
      if (self[N.jforce] > 0) {
        resetManual();
        distance = Math.hypot(self[N.hspeed], self[N.vspeed]);
        runCycle.tick(self, distance, self[N.hspeed], now);
      } else if (self[N.anim] === ANIM_STANCE) {
        distance = moveManually(self, dir, accel);
        runCycle.tick(self, distance, manual.vx, now);
      } else {
        resetManual();                                       // tackle/throw anim: respect the game
        runCycle.pause();
      }
      self[N.my_accel] = fatigue(accel, distance, self[N.stamina], boost);

      if (ball[N.state] === STATE_AIMING && isPastLine(self)) {
        H.makeRunner(ball, ball, true);
        self[N.hspeed] += manual.vx;                         // keep the momentum of a manual move
        self[N.vspeed] += manual.vy;
        resetManual();
        pointer.ignoreDrag();
        debug('QB crossed the line of scrimmage: now a runner, throwing disabled');
      }
    });
    return result;
  }

  function onPlayerPhysics(self, original, args, thisArg) {
    // Cheap filter: anyone not running and not the QB goes straight through.
    const role = self[N.position];
    const maybeQB = role === POS_QB || self[N.qb_rushing];
    if (!maybeQB && self[N.anim] !== ANIM_RUN) return original.apply(thisArg, args);

    const ball = safely(() => ballOf(self), null);
    if (!maybeQB) {
      const r = original.apply(thisArg, args);
      safely(() => learnRunSprite(self, ball));
      return r;
    }

    const controlled = safely(() => isActive(ball) && holds(ball, self) && !isKick(self), false);
    if (!controlled) {
      if (runCycle.qb === self) safely(() => (isActive(ball) ? runCycle.pause() : runCycle.reset()));
      const r = original.apply(thisArg, args);
      safely(() => learnRunSprite(self, ball));
      return r;
    }
    if (lastLoggedPlay !== ball) { lastLoggedPlay = ball; debug('QB has the ball; keyboard control active'); }

    const runner = safely(() => isRunner(self, ball), false);
    // Holding forward keeps the scramble boost. The game sets the force again every tick.
    if (CONFIG.scrambleBoost > 1 && runner && self[N.jforce] > 0 && holdingForward(self)) self[N.jforce] = Math.max(self[N.jforce], CONFIG.scrambleBoost);
    const dir = runner ? null : inputDirection();
    const r = dir === null
      ? passThrough(self, ball, original, args, thisArg)
      : keyControl(self, ball, dir, original, args, thisArg);
    safely(() => learnRunSprite(self, ball));
    return r;
  }

  // The game has its own keys for the ball carrier: W/S sidestep, A/D stutter-step or dive.
  // They'd fire on the same key presses that steer the QB, so skip them while a key steers a
  // scrambling QB behind the line. Past it, and for every other ball carrier, they work as usual.
  function onNativeKeys(self, original, args, thisArg) {
    const steering = safely(() => {
      if (!self[N.qb_rushing] || inputDirection() === null) return false;
      const ball = ballOf(self);
      return holds(ball, self) && !isRunner(self, ball);
    }, false);
    if (steering) pointer.ignoreDrag();
    if (steering || (self[N.qb_rushing] && pointer.isStale())) {
      H.gml[N.flickVelX] = 0;                                // drop swipes; new key presses are read by the original
      H.gml[N.flickVelY] = 0;
    }
    if (steering) return undefined;
    safely(() => { if (N.flickVelX && holds(ballOf(self), self)) stickToSwipe(self); });
    return original.apply(thisArg, args);
  }

  // Older builds only: mark the QB when the game (or the mod) makes him a runner.
  function onMakeRunner(ball, original, args, thisArg) {
    const result = original.apply(thisArg, args);
    safely(() => { if (ball[N.state] === STATE_CARRIED) inst(ball, ball[N.holder])[N.qb_rushing] = true; });
    return result;
  }


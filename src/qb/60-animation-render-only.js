  // ===== animation (render only) ===================================================
  // Fixed-interval stride clock. Pocket (stance anim): draw swaps in the run sprite + this
  // frame. Scramble (run anim): game's run sprite, frame from this clock. Restored after draw.
  const runCycle = {
    qb: null, frame: 0, timer: 0, lastTime: 0, facing: 0,
    tick(qb, speed, vx, now) {
      const A = CONFIG.animation;
      const dt = this.lastTime ? Math.min((now - this.lastTime) / 1000, A.maxDt) : 0;
      this.lastTime = now;
      this.qb = qb;
      if (Math.abs(vx) > 0.05) this.facing = Math.sign(vx);
      if (speed < A.minSpeed) return;                       // stationary: hold frame
      this.timer += A.mode === 'speed'
        ? dt * Math.min(speed * A.fpsPerSpeed, A.maxFps)
        : dt / A.secondsPerFrame;
      while (this.timer >= 1) { this.timer -= 1; this.frame += 1; }
    },
    pause() { this.qb = null; this.lastTime = 0; },          // keep frame: resume without a jump
    reset() { this.pause(); this.frame = 0; this.timer = 0; this.facing = 0; },
  };

  const DEEP_DRAG = 85;           // the drag at which the game switches to its pulled-back pose
  const LEGS = 6;                 // rows of a player sprite, from the feet up, that are legs
  let windUp = null, spritesHooked = false;
  function hookSprites() {
    const S = window.__brb && window.__brb.sprites && window.__brb.sprites();
    if (!S || spritesHooked) return Boolean(S);
    spritesHooked = true;
    const whole = window[S.draw];
    window[S.draw] = function (self, sprite, frame, x, y, sx, sy, angle, colour, alpha) {
      if (!windUp || windUp.self !== self || sprite !== runSprite) return whole.apply(this, arguments);
      const up = windUp, legs = S.height(sprite) - LEGS, body = S.height(up.sprite) - LEGS;
      S.part(self, sprite, frame, 0, legs, null, LEGS, x, y, sx, sy, alpha);
      S.part(self, up.sprite, up.frame, 0, 0, null, body, x, y, up.facing, sy, alpha);
    };
    return true;
  }

  // How the QB should look right now if the mod is running his legs, otherwise null. wind is the game's
  // pulled-back arm, kept above the running legs when he is lined up for a deep throw.
  function poseOf(self) {
    const anim = self[N.anim];
    if (runCycle.qb !== self || (anim !== ANIM_RUN && (anim !== ANIM_STANCE || runSprite === null))) return null;
    const scale = self[N.image_xscale];
    const pose = { sprite: self[N.sprite_index], frame: runCycle.frame, facing: scale, wind: null };
    if (anim !== ANIM_STANCE) return pose;
    const ball = safely(() => ballOf(self), null);
    if (ball && ball[N.state] === STATE_AIMING && ball[N.dragdist] > DEEP_DRAG) pose.wind = { sprite: pose.sprite, frame: self[N.image_index], facing: scale };
    pose.sprite = runSprite;
    if (runCycle.facing) pose.facing = Math.abs(scale || 1) * runCycle.facing;
    return pose;
  }

  // Runs fn while the player has that pose, then puts his own back.
  function posed(self, pose, fn) {
    const saved = [self[N.sprite_index], self[N.image_index], self[N.image_xscale]];
    [self[N.sprite_index], self[N.image_index], self[N.image_xscale]] = [pose.sprite, pose.frame, pose.facing];
    try { return fn(); } finally { [self[N.sprite_index], self[N.image_index], self[N.image_xscale]] = saved; }
  }
  // The replay records these poses, and gives back the arm of the frame it is showing.
  if (window.__brb) Object.assign(window.__brb, { poseOf: (self) => (N ? poseOf(self) : null), posed });

  function drawPlayer(self, original, args, thisArg) {
    const replay = window.__brb && window.__brb.replaying && window.__brb.replaying();
    const pose = replay ? null : poseOf(self);
    const wind = replay ? replay.get(self) : pose && pose.wind;
    if (wind && hookSprites()) windUp = { self, ...wind };
    try {
      const draw = () => original.apply(thisArg, args);
      return pose ? posed(self, pose, draw) : draw();
    } finally { windUp = null; }
  }


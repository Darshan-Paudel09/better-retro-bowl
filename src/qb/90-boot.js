  // ===== boot ======================================================================
  function install(found) {
    H = found;
    N = found.N;
    runSprite = safely(findRunSprite, null);
    window.addEventListener('keydown', setKey(true), true);
    window.addEventListener('keyup', setKey(false), true);
    window.addEventListener('pointerdown', (e) => { if (!onStick(e)) pointer.press(); }, true);
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, (e) => { if (!onStick(e)) pointer.release(); }, true);
    window.addEventListener('blur', () => { for (const k in held) held[k] = false; });

    status.hooks.physics = patchFunction('physics', found.physics, onPlayerPhysics);
    status.hooks.draw = patchFunction('draw', found.draw, drawPlayer);
    if (found.ownRushing) {
      status.hooks.makeRunner = patchFunction('makeRunner', found.makeRunner, onMakeRunner);
      const original = found.makeRunner;
      found.makeRunner = function (ball) { return onMakeRunner(ball, original, arguments, this); };
    }
    if (found.nativeKeys) status.hooks.nativeKeys = patchFunction('nativeKeys', found.nativeKeys, onNativeKeys);
    status.missing = [];
    status.controllerId = found.controllerNumber;
    status.state = status.hooks.physics.length && status.hooks.draw.length ? 'installed' : 'partial';
    log(`${status.state}: controller ${status.controllerId}; patched`, status.hooks);
    if (status.state !== 'installed') warn('some hooks could not be patched; QB control may not work');
  }

  function boot() {
    if (window.__qbScramble) return;               // once per frame/page
    window.__qbScramble = status;                  // inspect in the console: __qbScramble
    const started = Date.now();
    let lastMissing = '';

    (function attempt() {
      const result = safely(discover, { missing: ['discovery error'] });
      if (result.found) { safely(() => install(result.found)); return; }

      const missing = result.missing.join(', ');
      status.missing = result.missing;
      // No canvas: not a game frame (ads, embeds). Stay silent there.
      if (missing !== 'game canvas' && missing !== lastMissing) { log('waiting for game:', missing); lastMissing = missing; }
      if (Date.now() - started < CONFIG.discoveryTimeoutMs) { setTimeout(attempt, 500); return; }

      status.state = 'unsupported';
      if (missing !== 'game canvas') {
        warn(`gave up: could not find ${missing}. The site's bundle may have changed; the game runs unmodified.`);
      }
    })();
  }

  boot();

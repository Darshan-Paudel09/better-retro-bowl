  // The game's camera can't show a very long throw. While one is being aimed, and while it is in the
  // air, slide the view downfield (and widen it a little: any more shows blank space above the field).
  const MAX_ZOOM = 1.06;
  const AHEAD = 0.6;       // share of the view's width that is normally downfield of the QB
  const MAX_SLIDE = 0.3;   // share of the width the view can slide before the QB leaves the screen
  const DIME_ZOOM = 1.5, FAR_EDGE = 0.045, NEAR_EDGE = 0.035;   // with the DIME badge both the landing spot and the QB have to be in view, this far from the sides
  function installCamera({ N, lookupKey, controllerId }) {
    let names = null;
    for (const k of Object.keys(window)) {
      const fn = read(window, k);
      if (typeof fn !== 'function') continue;
      const s = source(fn);
      if (!s.includes('"op_zoom"')) continue;
      const size = /(\w+)\(\s*[\w.]+\[[^\]]*\]\s*,\s*\w+\(960,/.exec(s);
      const getX = /(\w+)\(\s*[\w.]+\[[^\]]*\]\s*\)\s*,/.exec(s);
      const setPos = [...s.matchAll(/(\w+)\(\s*[\w.]+\[[^\]]*\]\s*,\s*\w+\s*,\s*\w+\s*\)/g)].pop();
      if (size && getX && setPos) { names = { size: size[1], getX: getX[1], setPos: setPos[1] }; break; }
    }
    if (!names || Object.values(names).some((n) => typeof read(window, n) !== 'function')) {
      console.warn('[brb] camera not found, long throws keep the normal view');
      return;
    }
    const view = { x: 0, y: 0, w: 480, h: 270, frame: 0 };      // what the camera shows, for signs over players. frame: goes up by one each frame
    let zoom = 1, slide = 0, targetZoom = 1, targetSlide = 0, applied = 0, camera = null, dir = 1, gameX = 0;
    const real = { size: window[names.size], getX: window[names.getX], setPos: window[names.setPos] };

    // Called once per frame by the match camera, before it reads and moves the view.
    window[names.size] = function (cam, w, h) {
      view.frame++;
      try {
        const inst = (id) => window[lookupKey](null, null, id);
        const ball = window.global[N.master_ball] > 0 ? inst(window.global[N.master_ball]) : null;
        const state = ball ? ball[N.state] : -1;
        if (state === BALL_WITH_QB && ball[N.holder] > 0 && on('longThrow')) {
          const need = carry((ball[N.dragdist] || 0) * inst(ball[N.holder])[N.my_throw_power]) + 30;
          const spot = window.__brb.dime && window.__brb.dime();
          dir = inst(controllerId)[N.drivedir];
          if (spot) {
            // Widening the view adds room on its right, whichever way the offense goes, so work out where its left side has to be.
            const qbX = inst(ball[N.holder]).x;
            targetZoom = clamp(Math.abs(spot.x - qbX) / (w * (1 - FAR_EDGE - NEAR_EDGE)), 1, DIME_ZOOM);
            const wide = w * targetZoom;
            const left = dir > 0 ? Math.min(spot.x - wide * (1 - FAR_EDGE), qbX - wide * NEAR_EDGE) : Math.max(spot.x - wide * FAR_EDGE, qbX - wide * (1 - NEAR_EDGE));
            targetSlide = Math.max(0, (left - gameX) * dir);
          } else {
            targetZoom = clamp(need / (w * (AHEAD + MAX_SLIDE)), 1, MAX_ZOOM);
            targetSlide = clamp(need - w * targetZoom * AHEAD, 0, w * targetZoom * MAX_SLIDE);
          }
        } else if (state !== BALL_IN_AIR) { targetZoom = 1; targetSlide = 0; }   // ball in the air: keep the view
        // Slow on purpose: a glide, not a jump. Quicker with the DIME badge, whose circle is no use off the screen.
        const ease = state === BALL_WITH_QB && targetSlide > slide && window.__brb.dime && window.__brb.dime() ? 0.07 : 0.025;
        zoom += (targetZoom - zoom) * ease;
        slide += (targetSlide - slide) * ease;
        camera = cam;
        if (window.__brb) { view.w = w * zoom; view.h = h * zoom; window.__brb.view = view; }
        if (Math.abs(zoom - 1) > 0.005) return real.size.call(this, cam, w * zoom, h * zoom);
      } catch (e) { targetZoom = 1; targetSlide = 0; }
      return real.size.apply(this, arguments);
    };
    // The game eases the view from where it was, so hide the slide from it and add it back on the way out.
    window[names.getX] = function (cam) {
      const x = real.getX.apply(this, arguments);
      return cam === camera ? x - applied : x;
    };
    window[names.setPos] = function (cam, x, y) {
      if (cam !== camera) return real.setPos.apply(this, arguments);
      gameX = x;
      const shown = Math.abs(slide) > 0.5 ? Math.max(0, x + slide * dir) : x;
      applied = shown - x;
      view.x = shown;
      view.y = y;
      return real.setPos.call(this, cam, shown, y);
    };
    installStands();
    console.log('[brb] long-throw camera installed');
  }


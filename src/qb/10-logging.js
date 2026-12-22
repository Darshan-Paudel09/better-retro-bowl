  // ===== logging ===================================================================
  const TAG = '[qb-scramble]';
  const log = (...a) => console.log(TAG, ...a);
  const warn = (...a) => console.warn(TAG, ...a);
  const debug = (...a) => { if (CONFIG.debug) console.debug(TAG, ...a); };
  const status = { state: 'starting', missing: [], hooks: {} };

  function safely(fn, fallback) {
    try { return fn(); } catch (e) { warn('error (game left untouched):', e); return fallback; }
  }


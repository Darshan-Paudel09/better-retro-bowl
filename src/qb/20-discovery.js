  // ===== discovery =================================================================
  const globalKeys = () => { try { return Object.keys(window); } catch (e) { return []; } };
  const read = (obj, key) => { try { return obj[key]; } catch (e) { return undefined; } };
  const source = (fn) => { try { return Function.prototype.toString.call(fn); } catch (e) { return ''; } };
  // Ad iframes appear as window[0], window[1], ... and reading a cross-origin one throws, so skip
  // every window. `.window` is one of the few properties readable cross-origin.
  const isWindow = (v) => read(v, 'window') === v;
  const isPlainData = (v) => v && typeof v === 'object' && !(v instanceof Node) && !isWindow(v);

  function findCanvas() {
    return document.querySelector('canvas#canvas') || document.querySelector('canvas');
  }

  // The bundle starts with `var X = { readable_name: "_obf", ... }`.
  function findNameMap() {
    for (const key of globalKeys()) {
      const v = read(window, key);
      if (isPlainData(v) && typeof read(v, 'x_scrim') === 'string' && typeof read(v, 'my_accel') === 'string') return v;
    }
    return null;
  }

  // Object table entry for obj_player: an array element with a value of "obj_player".
  function findPlayerEntry() {
    for (const key of globalKeys()) {
      const table = read(window, key);
      if (!isPlainData(table)) continue;
      for (const k in table) {
        const list = read(table, k);
        if (!Array.isArray(list) || list.length < 50) continue;
        for (const obj of list) {
          if (isPlainData(obj) && Object.keys(obj).some((p) => read(obj, p) === 'obj_player')) return obj;
        }
      }
    }
    return null;
  }

  // Instance lookup + controller id, e.g. lookup(self, other, 98).x_scrim or, in some readable
  // builds, lookup(self, other, YYASSET_REF(0x2B)).gmldrivedir
  function findController(phys, N) {
    const m = new RegExp(`(\\w+)\\(\\s*\\w+,\\s*\\w+,\\s*(?:(\\w+)\\(\\s*)?(0x[\\da-fA-F]+|\\d+)\\s*\\)?\\s*\\)\\.(?:${N.x_scrim}|${N.drivedir})\\b`).exec(phys);
    if (!m || typeof read(window, m[1]) !== 'function') return null;
    if (m[2] && typeof read(window, m[2]) !== 'function') return null;
    const id = Number(m[3]);
    return {
      lookup: (...args) => window[m[1]](...args),        // by name: the runtime can swap this function
      controllerId: m[2] ? window[m[2]](id) : id,        // may be a reference object
      controllerNumber: id,
    };
  }

  // ----- readable builds: functions are globals called gml_Object_... / gml_Script_...
  const BUILT_IN = new Set(['hspeed', 'vspeed', 'sprite_index', 'image_index', 'image_xscale']);

  function discoverReadable(found) {
    const N = {};
    for (const n of [...NAMES, RUSHING, ...OPTIONAL_NAMES]) N[n] = BUILT_IN.has(n) ? n : `gml${n}`;
    found.N = N;
    found.gml = read(window, 'global');
    if (!isPlainData(found.gml)) return { missing: ['GML global object'] };

    // The physics is the player's end-step event, or a script that the controller calls per player.
    found.physics = ['gml_Object_obj_player_Step_2', 'gml_Script_s_obj_player_step2']
      .map((name) => read(window, name))
      .find((fn) => {
        const s = typeof fn === 'function' ? source(fn) : '';
        return s.includes(`.${N.jforce}`) && s.includes(`.${N.my_accel}`) && /\D0?\.94\b/.test(s);
      });
    if (!found.physics) return { missing: ['player physics function'] };
    found.draw = read(window, 'gml_Object_obj_player_Draw_0');
    if (typeof found.draw !== 'function') return { missing: ['player draw event'] };
    found.makeRunner = read(window, 'gml_Script_s_qb_run');
    if (typeof found.makeRunner !== 'function') return { missing: ['make-runner function'] };

    const controller = findController(source(found.physics), N);
    if (!controller) return { missing: ['instance lookup / controller id'] };
    Object.assign(found, controller);

    // Optional: the game's own keyboard moves (juke, dive).
    const keys = read(window, 'gml_Script_s_check_human_control');
    if (typeof keys === 'function') found.nativeKeys = keys;
    return { found };
  }

  function discover() {
    const found = {};
    found.canvas = findCanvas();
    if (!found.canvas) return { missing: ['game canvas'] };

    const map = findNameMap();
    if (!map) {
      return typeof read(window, 'gml_Script_s_qb_run') === 'function'
        ? discoverReadable(found)
        : { missing: ['readable-name table'] };
    }
    const N = {};
    const missing = NAMES.filter((n) => typeof map[n] !== 'string');
    if (missing.length) return { missing: missing.map((n) => `name "${n}"`) };
    for (const n of [...NAMES, ...OPTIONAL_NAMES]) N[n] = map[n];
    N[RUSHING] = map[RUSHING] || OWN_RUSHING;
    found.ownRushing = !map[RUSHING];
    found.N = N;

    found.gml = read(window, 'global');
    if (!isPlainData(found.gml)) return { missing: ['GML global object'] };

    const entry = findPlayerEntry();
    if (!entry) return { missing: ['obj_player object table entry'] };
    const events = Object.keys(entry).filter((k) => typeof entry[k] === 'function');
    const physicsKey = events.find((k) => {
      const s = source(entry[k]);
      return s.includes(`.${N.jforce}`) && s.includes('0.94') && s.includes(`.${N.hspeed}`);
    });
    // Draw event: calls draw(self, self.sprite_index, self.image_index, ...).
    // Whitespace-tolerant: some builds split the arguments across lines.
    const drawCall = new RegExp(`\\w+\\(\\s*\\w+,\\s*\\w+\\.${N.sprite_index},\\s*\\w+\\.${N.image_index},`);
    const drawKey = events.find((k) => k !== physicsKey && drawCall.test(source(entry[k])));
    if (!physicsKey) return { missing: ['player physics event'] };
    if (!drawKey) return { missing: ['player draw event'] };
    found.physics = entry[physicsKey];
    found.draw = entry[drawKey];

    const phys = source(found.physics);
    const controller = findController(phys, N);
    if (!controller) return { missing: ['instance lookup / controller id'] };
    Object.assign(found, controller);

    // Make-runner: sets qb_rushing = true (or, without that name, ball state 5) and position = 2 on the carrier.
    const runnerMark = found.ownRushing ? `.${N.state} = ${STATE_CARRIED};` : `.${N[RUSHING]} = true`;
    // Native keys (optional): turns a W key press (87) into a flick, i.e. juke or dive.
    for (const key of globalKeys()) {
      if (!/^_\w+$/.test(key)) continue;
      const fn = read(window, key);
      if (typeof fn !== 'function' || (fn.length !== 2 && fn.length !== 3)) continue;
      const s = source(fn);
      if (!found.makeRunner && fn.length === 3 && s.includes(runnerMark) && s.includes(`.${N.position} = 2`)) found.makeRunner = fn;
      if (!found.nativeKeys && fn.length === 2 && N.flickVelX && s.includes('(87)') && s.includes(`.${N.flickVelX} =`)) found.nativeKeys = fn;
      if (found.makeRunner && found.nativeKeys) break;
    }
    if (!found.makeRunner) return { missing: ['make-runner function'] };

    if (!phys.includes(String(ACCEL_FLOOR))) warn('physics constants differ from the analysed build; speeds may be off');
    return { found };
  }


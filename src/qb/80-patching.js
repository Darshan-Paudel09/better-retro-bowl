  // ===== patching ==================================================================
  // Walk window globals and everything reachable from them (breadth-first, bounded) and
  // call onMatch(container, key, path) for every property holding `target`.
  function forEachReference(target, maxDepth, onMatch) {
    const visited = new WeakSet();
    const queue = [];
    for (const key of globalKeys()) {
      const v = read(window, key);
      if (v === target) onMatch(window, key, key);
      else if (isPlainData(v)) queue.push([v, 0, key]);
    }
    const budget = 600000;
    for (let i = 0; i < queue.length && i < budget; i++) {
      const [obj, depth, path] = queue[i];
      if (visited.has(obj)) continue;
      visited.add(obj);
      let keys;
      try { keys = Array.isArray(obj) ? obj.keys() : Object.keys(obj); } catch (e) { continue; }
      for (const k of keys) {
        const v = read(obj, k);
        if (v === target) onMatch(obj, k, `${path}.${k}`);
        else if (depth < maxDepth && isPlainData(v) && !ArrayBuffer.isView(v)) queue.push([v, depth + 1, `${path}.${k}`]);
      }
    }
  }

  // Replace every reference to `original`: window globals, the object table entry, and the
  // runtime's object definitions (which copied the event functions at game start).
  function replaceEverywhere(original, wrapper) {
    const paths = [];
    forEachReference(original, 5, (obj, k, path) => {
      try { obj[k] = wrapper; paths.push(path); } catch (e) { /* read-only */ }
    });
    return paths;
  }

  const originals = {};
  function patchFunction(name, original, handler) {
    originals[name] = original;
    let calls = 0;
    const wrapper = function (self) {
      if (calls++ === 0) debug(`${name} hook running`);
      if (!window.__brb || !window.__brb.on('qbMove')) return original.apply(this, arguments);
      return handler(self, original, arguments, this);
    };
    status.calls = status.calls || {};
    Object.defineProperty(status.calls, name, { get: () => calls, enumerable: true });
    return replaceEverywhere(original, wrapper);
  }

  // Console check: __qbScramble.verify() -> any references to the unpatched events left?
  status.verify = () => {
    const left = {};
    for (const name in originals) {
      left[name] = [];
      forEachReference(originals[name], 7, (o, k, path) => left[name].push(path));
    }
    return left;
  };


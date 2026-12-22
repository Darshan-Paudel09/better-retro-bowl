  // Nothing from a practice reaches the career. The game saves with localStorage[name] = text, so
  // from the moment practice starts until the page reloads it gets a copy that drops its writes.
  function lockSave() {
    const real = window.localStorage, mine = (name) => /^RetroBowl/.test(String(name));
    const locked = new Proxy(real, {
      get(store, name) {
        if (name === 'setItem') return (key, value) => { if (!mine(key)) store.setItem(key, value); };
        if (name === 'removeItem') return (key) => { if (!mine(key)) store.removeItem(key); };
        if (name === 'clear') return () => {};
        const value = store[name];
        return typeof value === 'function' ? value.bind(store) : value;
      },
      set(store, name, value) { if (!mine(name)) store.setItem(name, value); return true; },
      deleteProperty(store, name) { if (!mine(name)) store.removeItem(name); return true; },
      defineProperty() { return false; },
    });
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => locked });
    return window.localStorage === locked;
  }

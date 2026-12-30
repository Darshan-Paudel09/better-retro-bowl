// Loads files of src/ the way build.py joins them, but in Node, with small fakes in place of the browser and the game.
// Nothing in here comes from Retro Bowl.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const FIELD = path.join(__dirname, '..', 'src', 'field');

// The game's own names are scrambled. Here every name stands for itself, so a fake player is just { x, y, jdir, ... }.
const N = new Proxy({}, { get: (_, name) => (typeof name === 'string' ? name : undefined) });

// files: which files of src/field/ to join. expose: what to hand to the test. world: what else is on window.
// Any install...() the files call but don't define does nothing, or what world.__stubs has for it, so one part can be tested
// without the rest.
function load(files, expose, world = {}) {
  const code = files.map((file) => fs.readFileSync(path.join(FIELD, file), 'utf8')).join('');
  const warnings = [], listeners = {}, options = new Set(), canvas = {};
  const clock = { now: 10000 }, random = { next: () => 0.5 };
  const window = {
    performance: { now: () => clock.now },
    console: { log() {}, warn: (...words) => warnings.push(words.map((word) => (word && word.stack) || String(word)).join(' ')) },
    document: { querySelector: (what) => (what === 'canvas' ? canvas : null) },
    addEventListener: (kind, fn) => { (listeners[kind] = listeners[kind] || []).push(fn); },
    __brb: { on: (name) => options.has(name) },
    ...world,
    __stubs: world.__stubs || {},
  };
  window.window = window;
  vm.createContext(window);
  vm.runInContext('Math', window).random = () => random.next();
  const stand = window.__stubs;
  const missing = [...new Set([...(code.match(/\binstall[A-Z]\w*(?=\()/g) || []), ...Object.keys(stand)])].filter((name) => !code.includes(`function ${name}(`));
  const stubs = missing.map((name) => `  const ${name} = window.__stubs.${name} || (() => {});\n`).join('');
  vm.runInContext(`(function () {\n  'use strict';\n${stubs}${code}\n  window.__exposed = { ${expose.join(', ')} };\n})();`, window, { filename: 'src/field (joined)' });
  return {
    ...window.__exposed,
    window,
    canvas,
    clock,
    random,
    options,
    fire: (kind, event = {}) => (listeners[kind] || []).forEach((fn) => fn(event)),
    // The mod catches its own errors and lets the game carry on. A test has to notice them.
    errors: () => warnings.filter((words) => /error/i.test(words)),
  };
}

module.exports = { N, load };

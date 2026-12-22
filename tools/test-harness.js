(() => { const W = window;
W.zz = (m) => new Promise((z) => setTimeout(z, m));
W.names = () => { for (const k of Object.keys(W)) { try { const v = W[k]; if (v && typeof v === 'object' && v.window !== v && typeof v.x_scrim === 'string') return v; } catch (e) {} } };
const src = (f) => Function.prototype.toString.call(f);
W.ev = (t, x, y, b) => { const c = document.querySelector('canvas'), r = c.getBoundingClientRect(); const a = { clientX: r.left + x * r.width / 960, clientY: r.top + y * r.height / 540, button: 0, buttons: b, bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true }; c.dispatchEvent(new PointerEvent('pointer' + t, a)); c.dispatchEvent(new MouseEvent('mouse' + t, a)); };
const tap = async (x, y) => { ev('move', x, y, 0); ev('down', x, y, 1); await zz(250); ev('up', x, y, 0); };
const click = (x, y) => { const c = document.querySelector('canvas'), r = c.getBoundingClientRect(); const o = { clientX: r.left + x * r.width / 960, clientY: r.top + y * r.height / 540, bubbles: true }; document.elementFromPoint(o.clientX, o.clientY).dispatchEvent(new MouseEvent('click', o)); };
W.start = async (opts) => {
  document.querySelectorAll('ins[data-vignette-loaded]').forEach((e) => e.remove());
  W.errs = []; const ow = console.warn; console.warn = (...a) => { errs.push(a.map(String).join(' ').slice(0, 200)); ow(...a); };
  for (const t of JSON.parse(sessionStorage.getItem('brbsrc')).slice(0, 3)) { const s = document.createElement('script'); s.textContent = t; document.body.appendChild(s); await zz(1500); }
  Object.assign(W.__brb.practice, opts);
  // before any call: collect defenders and players
  W.seen = new Set();
  for (const k of Object.keys(W)) { let f; try { f = W[k]; } catch (e) { continue; } if (typeof f === 'function' && /change\(self\)/.test(src(f))) W[k] = function (p) { seen.add(p); return f.apply(this, arguments); }; }
  await tap(698, 143); await zz(4500); await tap(48, 475); await zz(2500); click(557, 285); await zz(500); click(480, 359); await zz(500);
  W.save0 = localStorage.getItem('RetroBowl.0.savedata.ini'); W.realLS = localStorage;
  click(480, 430); const t = performance.now(); while (!__brb.practice.playing && performance.now() - t < 20000) await zz(50); W.ready = Math.round(performance.now() - t);
  W.N = names(); let lk; const re = new RegExp('(\\w+)\\(\\s*\\w+,\\s*\\w+,\\s*(\\d+)\\s*\\)\\.' + N.x_scrim + '\\b');
  for (const k of Object.keys(W)) { let f; try { f = W[k]; } catch (e) { continue; } if (typeof f === 'function') { const m = re.exec(src(f)); if (m) { lk = m[1]; W.ct = +m[2]; break; } } }
  W.I = (id) => W[lk](null, null, id); W.ball = () => I(W.global[N.master_ball]); W.M = () => I(ct);
  W.st = () => { try { return ball()[N.state]; } catch (e) { return -1; } };
  W.info = () => { const m = M(); return { score: [...m[N.team_score]], mine: +m[N.possession] === +m[N.human_team], down: m[N.down], togo: m[N.yards], spot: m[N.scrimmage], ball: st(), save: realLS.getItem('RetroBowl.0.savedata.ini') === save0 }; };
  for (const k of Object.keys(W)) { let f; try { f = W[k]; } catch (e) { continue; } if (typeof f === 'function' && /practice\.playing\) return over/.test(src(f))) { W.over = k; W.overs = []; W[k] = function (a, b, r) { overs.push(r); return f.apply(this, arguments); }; } }
  await zz(1000); return { ready, ...info(), hooked: !!W.over };
};
W.snapBall = async () => { const d = M()[N.drivedir]; ev('move', 480, 270, 0); await zz(100); ev('down', 480, 270, 1); await zz(200); ev('move', 480 - d * 80, 274, 1); await zz(300); return d; };
W.idle = async (n = 40) => { for (let i = 0; i < n && st() !== 0; i++) await zz(250); await zz(800); };
})();
window.play = async (secs, code) => { seen.clear(); const d = await snapBall(); const c = code === 'fwd' ? (d > 0 ? 'KeyD' : 'KeyA') : null; if (c) dispatchEvent(new KeyboardEvent('keydown', { code: c })); await zz(secs * 1000); if (c) dispatchEvent(new KeyboardEvent('keyup', { code: c })); if (!c) ev('move', 480, 274, 1); ev('up', 480, 274, 0); await idle(60); return info(); };
window.qbp = () => { const h = ball()[N.holder]; if (h > 0) window.qid = h; return I(window.qid); };
window.aimTrace = async (dist, n, code) => { const d = M()[N.drivedir], T = []; ev('move', 480, 270, 0); await zz(100); ev('down', 480, 270, 1); await zz(150); if (code) dispatchEvent(new KeyboardEvent('keydown', { code })); for (let i = 0; i < n; i++) { ev('move', 480 - d * dist * (i + 1) / n, 274, 1); await zz(90); const q = qbp(); T.push(st() + ' a' + q[N.anim] + ' s' + q[N.sprite_index] + ' i' + (+q[N.image_index]).toFixed(1) + ' d' + Math.round(ball()[N.dragdist])); } if (code) dispatchEvent(new KeyboardEvent('keyup', { code })); return T; };
window.film = async (sx, sy, w, times, wait) => { const c = document.querySelector('canvas'); let S = window.S_; if (!S) { S = window.S_ = document.createElement('canvas'); S.width = 1280; S.height = 800; S.style.cssText = 'position:fixed;inset:0;z-index:2147483647;width:1280px;height:800px;display:none'; document.body.append(S); } const g = S.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#000'; g.fillRect(0, 0, 1280, 800); for (let i = 0; i < times; i++) { await new Promise((z) => { const o = window.requestAnimationFrame; o(() => o(() => { const W = w * 1280, H = W * 396 / 424; g.drawImage(c, sx * 1280 - W / 2, sy * 800 - H / 2, W, H, (i % 3) * 427, Math.floor(i / 3) * 400, 424, 396); z(); })); }); await zz(wait); } };
window.grays = () => new Promise((z) => { const c = document.querySelector('canvas'); const o = window.requestAnimationFrame; o(() => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d'); g.drawImage(c, 0, 0); const y0 = Math.floor(c.height * 0.25), h = Math.floor(c.height * 0.65); const D = g.getImageData(0, y0, c.width, h).data; let n = 0; const at = []; for (let i = 0; i < D.length; i += 4) if (Math.abs(D[i] - 158) < 6 && Math.abs(D[i + 1] - 158) < 6 && Math.abs(D[i + 2] - 158) < 6) { n++; if (at.length < 400) at.push([i / 4 % c.width, y0 + Math.floor(i / 4 / c.width)]); } const cols = {}; at.forEach(([x]) => { const k = Math.floor(x / 40) * 40; cols[k] = (cols[k] || 0) + 1; }); z({ n, size: [c.width, c.height], cols }); }); });
window.team = () => { let o = 0, d = 0; const s = window.PL(); s.forEach((p) => (p[N.offense] === false ? d++ : o++)); return [o, d]; };
window.PL = () => { if (!window.plf) for (const k of Object.keys(window)) { let f; try { f = window[k]; } catch (e) { continue; } if (typeof f === 'function') { const s = f.toString(); if (s.includes('"s_destroy_match_objects"')) { const m = /= (\w+)\(\s*(\d+)\s*\)/.exec(s); window.plf = () => Object.values(window[m[1]](+m[2])).filter(Boolean); break; } } } return window.plf(); };
window.onerror = (m) => { errs.push('ERR ' + m); };

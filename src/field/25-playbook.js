  // More plays. The game has no playbook: it puts the back, two tight ends and two receivers in fixed places and
  // gives each a random route. This lines the same five up in real formations and draws them designed routes.
  //
  // To add a route, a formation or a play, edit the lists below.
  //
  // A route is a list of points from where the player starts: [yards upfield, distance across].
  // Across is in game pixels: + goes toward the middle of the field, - toward his sideline (7 = about a yard).
  // He keeps running the way the last leg points, unless it comes back toward the QB: then he stops there.
  const ROUTES = {
    // the route tree
    flat: [[1.5, -34], [2.5, -64]],     slant: [[3, 0], [7, 80]],           quickout: [[4, 0], [4, -34]],
    hitch: [[6, 0], [4.5, 18]],         curl: [[11, 0], [8.5, 22]],         comeback: [[13, 0], [10.5, -26]],
    out: [[8, 0], [8, -34]],            dig: [[10, 0], [10, 34]],           go: [[11, 0], [14, 0]],
    post: [[9, 0], [14, 42]],           corner: [[9, 0], [14, -42]],
    drag: [[1.5, 0], [3, 40], [3.5, 120]], cross: [[5, 0], [10, 70], [12, 140]],
    bubble: [[-1.5, -22], [-1, -58]],
    // out of the backfield
    swing: [[0.5, -46], [4, -82]],      wheel: [[1, -52], [4.5, -84], [16, -90]], check: [[8.5, -8], [7.5, -4]],
    // runs: the back follows these before the handoff, and the line opens the hole they point at
    dive: [[7, 0], [9, 0]],             offtackle: [[2.5, -22], [8, -40]],  sweep: [[1.5, -46], [8, -74]],
    stretch: [[2, 40], [8, 95]],        // starts beside the QB and crosses to the other side
    // blockers
    block: [[1.6, 0]],                  lead: [[4, 0], [5.5, 0]],           leadout: [[2, -20], [5.5, -36]],
  };
  const BLOCKS = ['block', 'lead', 'leadout'];
  const DEEP = { go: 'streak', wheel: 'streak', post: 'post', corner: 'corner' };   // so receivers use the longer throwing range

  // Where each man starts: [distance behind the line, distance from the center], + on the strong side, which is
  // picked at random. RB is the running back, TE1 and TE2 the tight ends, WR1 and WR2 the receivers.
  //   under: the QB starts under center and drops back    ball: he can take a handoff too    out: the RB plays receiver
  //   heavy: more likely when a yard or two is needed     wide: more likely when a lot is
  // A play gives the routes in this order: RB, TE1, TE2, WR1, WR2.
  const FORMATIONS = {
    doubles: { RB: [100, -34], TE1: [30, 82], TE2: [30, -82], WR1: [22, -135], WR2: [22, 135], plays: {
      'four verticals': 'check go go go go',
      'smash': 'check corner corner hitch hitch',
      'mesh': 'swing drag drag post go',
      'curl flat': 'check flat flat curl curl',
      'slant flat': 'check flat flat slant slant',
      'outs': 'check out out go go',
      'dig': 'swing dig go dig go' } },
    trips: { wide: true, RB: [100, -34], TE1: [30, 74], TE2: [30, 108], WR1: [22, -132], WR2: [22, 146], plays: {
      'flood': 'check flat out post go',
      'stick': 'swing hitch quickout slant go',
      'levels': 'check drag dig go curl',
      'y cross': 'check cross go dig go',
      'trips slants': 'swing slant slant go slant',
      'bubble screen': 'check hitch bubble go block' } },
    bunch: { RB: [100, -34], TE1: [36, 78], TE2: [16, 94], WR1: [22, -132], WR2: [36, 110], plays: {
      'bunch flood': 'check flat out post go',
      'bunch mesh': 'swing drag corner dig flat',
      'bunch spot': 'check flat corner slant hitch',
      'bunch cross': 'check cross go curl out',
      'bunch sweep': 'stretch block block slant go' } },
    stack: { RB: [100, 34], TE1: [40, 108], TE2: [40, -108], WR1: [18, -112], WR2: [18, 112], plays: {
      'stack verts': 'check out out go go',
      'stack slants': 'check flat flat slant slant',
      'stack smash': 'check corner corner hitch hitch',
      'stack cross': 'swing drag dig go post' } },
    'empty trips': { wide: true, RB: [30, -92], out: true, TE1: [28, 72], TE2: [30, 108], WR1: [22, -140], WR2: [22, 146], plays: {
      'empty stick': 'slant hitch quickout go go',
      'empty flood': 'drag flat out go go',
      'empty verts': 'hitch cross go go go',
      'empty curls': 'flat hitch flat curl curl' } },
    'empty wide back': { wide: true, RB: [22, -146], out: true, TE1: [30, 80], TE2: [14, 60], WR1: [30, -98], WR2: [22, 138], plays: {
      'back go': 'go go drag out curl',
      'back slant': 'slant out drag flat go',
      'back hitch': 'hitch out drag corner go' } },
    ace: { under: true, RB: [135, 0], TE1: [12, 60], TE2: [12, -60], WR1: [22, -138], WR2: [22, 138], plays: {
      'te seams': 'check go go comeback comeback',
      'te outs': 'check out out go go',
      'te cross': 'swing cross drag go post',
      'inside run': 'dive block block slant hitch',
      'play action': 'dive go drag post curl' } },
    'wing twins': { under: true, RB: [135, 0], TE1: [12, 60], TE2: [34, 78], WR1: [22, -138], WR2: [30, -98], plays: {
      'power sweep': 'sweep block block go slant',
      'twins smash': 'check block flat hitch corner',
      'twins slant': 'check go flat slant flat',
      'twins post': 'offtackle block drag post out' } },
    'i formation': { under: true, heavy: true, RB: [140, 0], TE1: [78, 16], TE2: [12, 60], WR1: [22, -135], WR2: [22, 135], plays: {
      'iso': 'dive lead block slant hitch',
      'power': 'offtackle leadout block go curl',
      'fullback flat': 'dive flat drag go comeback',
      'pa cross': 'dive flat cross go dig' } },
    'heavy wing': { under: true, heavy: true, RB: [135, 0], TE1: [12, 46], TE2: [30, 62], WR1: [22, -130], WR2: [26, -58], plays: {
      'jumbo power': 'offtackle block leadout slant block',
      'te flat': 'dive block flat go drag',
      'te seam': 'dive go block curl flat' } },
    'split backs': { RB: [100, -36], TE1: [100, 36], ball: 'TE1', TE2: [12, 60], WR1: [22, -135], WR2: [22, 138], plays: {
      'split lead': 'stretch leadout block slant go',
      'split slants': 'check flat hitch slant slant',
      'split cross': 'swing check cross go dig',
      'split curls': 'check flat go curl curl' } },
    'receiver back': { RB: [100, -36], WR2: [100, 36], ball: 'WR2', TE1: [30, 84], TE2: [12, -60], WR1: [22, -138], plays: {
      'slash wheel': 'check dig hitch go wheel',
      'slash flat': 'check slant hitch curl flat',
      'slash dive': 'dive block block go check' } },
    'fullback gun': { RB: [100, -36], TE1: [68, 40], TE2: [30, -84], WR1: [22, -138], WR2: [22, 138], plays: {
      'gun lead': 'stretch leadout hitch slant go',
      'max protect': 'check block corner hitch go',
      'gun flat': 'check flat go curl curl' } },
  };
  const FIVE = ['RB', 'TE1', 'TE2', 'WR1', 'WR2'], FIVE_NUMBERS = [2, 8, 9, 10, 11];
  const MIX = [true, true, false, false];  // new and old plays, dealt out in a random order: always half and half
  const LEFT = 132, RIGHT = 468;          // keep routes this side of the sidelines
  const EDGE = 135, TACKLES = 60;         // nobody lines up more than this far from the middle of the field

  // How far from the ball a man lines up, on side 1 or -1. The ball is often left or right of the middle of the
  // field, so a line-up too wide for the short side closes up, keeping its spacing. middle is where the ball is.
  function spread(f, width, side, middle) {
    const way = Math.sign(width) * side, room = way > 0 ? 300 + EDGE - middle : middle - 300 + EDGE;
    const widest = Math.max(...['RB', 'TE1', 'TE2', 'WR1', 'WR2'].map((job) => f[job][1] * Math.sign(width)));
    if (Math.abs(width) <= TACKLES || widest <= room) return width * side;
    return way * (TACKLES + (Math.abs(width) - TACKLES) * (room - TACKLES) / (widest - TACKLES));
  }

  function installPlaybook(N, inst, controllerId, touch, roster) {
    const find = (n, ...parts) => Object.keys(window).find((k) => {
      const fn = read(window, k);
      return typeof fn === 'function' && fn.length === n && parts.every((part) => source(fn).includes(part));
    });
    const lineUp = find(2, '"route_fb_flat2"', `.${N.te_blocking}`);         // places one offensive player
    const defend = find(2, `.${N.defensive_cover}`, '2320', `.${N.y_scrim}`, `.${N.inum}`);   // the same for the defense
    const readers = findRouteReaders(N);
    const line = lineUp ? source(window[lineUp]) : '';
    const [, copy] = new RegExp(`\\.${N.my_route} = (\\w+)\\(\\d+\\)`).exec(line) || [];      // makes a new route
    const at = readers ? source(window[readers.x]) : '';
    const [, paths, list] = /= (\w+)\.(\w+)\[/.exec(at) || [], [, points] = /\.(\w+)\[\w+\]\.x\b/.exec(at) || [];
    const lost = ['te_blocking', 'gamepractice', 'y_scrim', 'inum'].find((n) => typeof N[n] !== 'string');
    if (lost || !lineUp || !roster || !copy || !paths || !points) { console.warn('[brb] could not set up the playbook', lost || ''); return; }

    const all = Object.entries(FORMATIONS).flatMap(([formation, f]) => Object.entries(f.plays).map(([name, routes]) => ({ formation, f, name, routes: routes.split(' ') })));
    for (const p of all) if (p.routes.length !== 5 || p.routes.some((r) => !ROUTES[r])) console.warn('[brb] check this play:', p.name);
    const recent = [];
    let play = null, deck = [];
    // next: set to one of the plays above to call it. called: a play of the user's own (see 26-my-plays.js).
    const book = { all, next: null, called: null, get play() { return play; }, formations: FORMATIONS, routes: ROUTES, jobs: FIVE, bend, spread, blocks: BLOCKS };
    if (window.__brb) window.__brb.playbook = book;

    // The turns of a route from y0, kept in bounds: [yards upfield, y].
    function bend(y0, steps, inward) {
      return steps.map(([up, across]) => [up, clamp(y0 + across * inward, Math.min(LEFT, y0), Math.max(RIGHT, y0))]);
    }

    function choose(match) {
      if (book.called) {                   // drawn by the user: the better receiver and tight end get the first spot
        const first = match[N.quarter] === 1 || match[N.quarter] === 4;
        return { ...book.called, jobs: first ? { 2: 'RB', 10: 'TE1', 8: 'TE2', 9: 'WR1', 11: 'WR2' } : { 2: 'RB', 8: 'TE1', 10: 'TE2', 11: 'WR1', 9: 'WR2' } };
      }
      if (!on('plays')) return null;
      if (!book.next) {
        if (!deck.length) deck = [...MIX];
        if (!deck.splice(Math.floor(Math.random() * deck.length), 1)[0]) return null;
      }
      const practice = window.__brb.practice, seven = practice.active && practice.defense === SEVEN;
      const toGo = match[N.yards];
      const options = all.filter((p) => !recent.includes(p) && !(seven && p.routes.some((r) => BLOCKS.includes(r))));
      const weight = ({ f }) => (toGo <= 2 ? (f.heavy ? 4 : f.wide ? 0.5 : 1) : toGo >= 8 ? (f.heavy ? 0.4 : f.wide ? 1.5 : 1) : 1);
      let pick = Math.random() * options.reduce((sum, p) => sum + weight(p), 0);
      const chosen = book.next || options.find((p) => (pick -= weight(p)) < 0) || options[0];
      book.next = null;
      recent.push(chosen);
      if (recent.length > 12) recent.shift();
      // The strong side and which of the two tight ends and receivers does which job change from play to play.
      // A lopsided line-up goes to the open side of the field.
      const lean = FIVE.reduce((sum, job) => sum + chosen.f[job][1], 0), off = 300 - match[N.y_scrim];
      const side = Math.abs(lean) > 60 && Math.abs(off) > 10 ? Math.sign(lean * off) : Math.random() < 0.5 ? 1 : -1, te = Math.random() < 0.5, wr = Math.random() < 0.5;
      return { ...chosen, side, jobs: { 2: 'RB', 8: te ? 'TE1' : 'TE2', 10: te ? 'TE2' : 'TE1', 9: wr ? 'WR1' : 'WR2', 11: wr ? 'WR2' : 'WR1' } };
    }

    function draw(player, steps, inward, dir) {
      const x0 = player[N.my_route_startx] = player.x, y0 = player[N.my_route_starty] = player.y;
      let id = player[N.my_route];
      if (!(id >= 0) || !window[paths][list][id]) id = player[N.my_route] = window[copy](0);
      const route = window[paths][list][id][points], model = route[0];
      const room = dir > 0 ? 2450 - x0 : x0 - 150;                    // to the back of the end zone
      const squeeze = Math.min(1, room / (20 * Math.max(...steps.map(([up]) => up), 1)));
      route.length = 0;
      for (const [up, to] of [[0, y0], ...bend(y0, steps, inward)]) {
        const y = to - y0;
        // The game flips routes that start in the lower half of the field.
        route.push(Object.assign(Object.create(Object.getPrototypeOf(model)), model, { x: up * 20 * squeeze * dir, y: y0 > 300 ? -y : y }));
      }
    }

    function place(player, match) {
      const number = player[N.inum], dir = match[N.drivedir], { f, side, jobs, routes } = play;
      const put = (depth, width) => {
        player.x = match[N.x_scrim] - depth * dir;
        player.y = match[N.y_scrim] + spread(f, width, side, match[N.y_scrim]);
      };
      if (number === 1) {
        put(f.under ? 40 : 100, 0);
        if (f.under) draw(player, [[-3.2, 0]], 1, dir); else player[N.my_route] = NO_ROUTE;
        return;
      }
      const job = jobs[number];
      if (!job) return;
      const route = routes[FIVE.indexOf(job)], [depth, width] = f[job];
      put(depth, width);
      player[N.te_blocking] = BLOCKS.includes(route);
      // A lead blocker goes through the hole ahead of the runner (see leadBlock in 20-plays.js).
      player.brbLead = route.startsWith('lead') ? { run: RUNS.includes(routes[0]), hit: false } : null;
      if (N.my_route_name) player[N.my_route_name] = DEEP[route] ? `route_${DEEP[route]}` : 'route_hitch';
      const outside = (Math.sign(width) || 1) * side;                  // which way his sideline is
      draw(player, ROUTES[route], -outside, dir);
    }

    let warned = false;
    const safe = (fn) => { try { fn(); } catch (e) { if (!warned) { warned = true; console.warn('[brb] playbook error, using the game\'s play', e); } play = null; } };
    const follow = (key, change) => {
      const original = window[key];
      window[key] = function (self) {
        const result = original.apply(this, arguments);
        safe(() => change(self));
        return result;
      };
    };
    follow(lineUp, (player) => {
      const match = inst(controllerId);
      if (player[N.inum] === 1) play = window.__brb && !match[N.kicking] && !practiceMode() ? choose(match) : null;
      player.brbLead = null;
      if (play) place(player, match);
    });
    const app = new RegExp(`(\\d+)\\s*\\)\\.${N.gamepractice}\\b`).exec(line);   // the game's own training drills keep their plays
    const practiceMode = () => { try { return !!app && !!inst(Number(app[1]))[N.gamepractice]; } catch (e) { return false; } };

    // Now that he has his own name and ratings, change what he does this play.
    let handoffs = [];                       // everyone who can take a handoff, with his real position
    follow(roster, (player) => {
      if (player[N.offense] === false) return;
      if (player[N.inum] === 1) handoffs = [];
      // The game only shows the initials of receivers and tight ends who run a route. Show everyone's but the QB's.
      const name = /^(.)\.(.)/.exec(player[N.pos_name] || '');
      if ((on('plays') || play) && name && FIVE_NUMBERS.includes(player[N.inum]) && N.pos_name3) player[N.pos_name3] = name[0];
      if (inst(controllerId)[N.kicking]) return;                       // the last play is still kept here, and would make the returner a running back
      const job = play && play.jobs[player[N.inum]];
      if (!job) return;
      if (job === 'RB' && play.f.out) player[N.position] = 4;          // covered like a receiver, and no handoff
      if (play.f.ball === job && player[N.position] !== POS_BLOCKER) {
        handoffs.push({ player, position: player[N.position] });
        player[N.position] = POS_RB;
      }
      if (job === 'RB' && !play.f.out) handoffs.push({ player, position: 4 });
    });
    // The game hands the ball to every running back in turn. With two, only the one you tapped should get it.
    if (touch) {
      follow(touch.key, (ball) => {
        if (handoffs.length < 2 || ball[N.state] !== BALL_HANDOFF) return;
        const { x, y } = touch.spot(), gap = ({ player }) => Math.hypot(player.x - x, player.y - y);
        handoffs.sort((a, b) => gap(a) - gap(b)).slice(1).forEach((h) => { h.player[N.position] = h.position; });
        handoffs = [];
      });
    } else {
      console.warn('[brb] handoff not found: only the running back can take one');
      for (const f of Object.values(FORMATIONS)) delete f.ball;
    }

    // Cornerbacks line up in fixed spots. Put them across from the widest man on their side, or if nobody is out
    // there, over the next man on the loaded side.
    if (defend) follow(defend, (player) => {
      if (!play || player[N.position] !== POS_CORNER || (player[N.inum] !== 8 && player[N.inum] !== 9)) return;
      const { f, side } = play, mine = player[N.inum] === 8 ? -1 : 1, middle = inst(controllerId)[N.y_scrim];
      const spots = FIVE.map((job) => f[job]).filter(([depth]) => depth < 60).map(([, width]) => spread(f, width, side, middle)).sort((a, b) => Math.abs(b) - Math.abs(a));
      const here = spots.filter((y) => y * mine > 70), there = spots.filter((y) => y * mine < -70);
      const y = here.length ? here[0] : there[1];
      if (y !== undefined) player.y = clamp(middle + y, LEFT, RIGHT);
    });
    console.log(`[brb] playbook installed: ${all.length} plays, ${Object.keys(FORMATIONS).length} formations, ${Object.keys(ROUTES).length} routes`);
  }


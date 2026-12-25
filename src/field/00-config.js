
  // Distances are game pixels (about 20 = one yard upfield, 7 = one yard sideways).
  // depth: how far behind the line of scrimmage. width: how far from the center.
  const POCKET = {
    center:   { depth: 12, width: 0 },
    guard:    { depth: 16, width: 15 },
    tackle:   { depth: 30, width: 42 },
    tightEnd: { depth: 34, width: 56 },
  };
  const EDGE_RUSH_WIDTH = 64;    // how wide edge rushers run before turning the corner
  const CORNER = 25;             // they turn in once they are this close to the QB's depth
  const RIDE = { depth: 85, width: 52 };  // tackles and tight ends push a rusher upfield toward this spot, past the pocket
  const RIDE_SPEED = 0.5;        // px per tick
  const HOLD_TIME = 3500;        // ms after the snap that blockers can't be knocked down
  const OUTSIDE_RANGE = 60;      // tackles and tight ends pick up a rusher from this far
  const INSIDE_RANGE = 28;       // the center and guards stay in their lane
  // The game's line-up numbers: blocker type and side (-1 = top of the screen).
  const SLOTS = {
    3: ['center', 0], 4: ['guard', -1], 5: ['guard', 1], 6: ['tackle', -1],
    7: ['tackle', 1], 8: ['tightEnd', 1], 10: ['tightEnd', -1],
  };

  const POS_QB = 1, POS_TE = 3, POS_BLOCKER = 5, POS_LINE_RUSHER = 6;
  // 7 on 7: how long the center holds a blitzer (ms), and the blitzer's push before and after he gets free.
  const BLOCK_MIN = 1600, BLOCK_MAX = 2800, BLITZ_SPEED = 1, FREE_SPEED = 1.25, CONTACT = 18;
  const BALL_WITH_QB = 2;        // dropback / aiming
  const BALL_IN_AIR = 3;
  const NO_CONTACT = 100, BUMP = 150;   // on a pass: px past the line where defenders must leave receivers alone, and ms a bump lasts before that
  const BALL_CARRIED = 5, BALL_HANDOFF = 19, POS_RB = 2;
  const RUN_PUSH = 0.5;          // px per tick a run blocker drives his man
  const HOLE = 28;               // how far to each side of the running path defenders are driven
  const RUN_HOLD = 1200;         // ms after the handoff that run blockers can't be knocked down
  const LEAD_GUARD = 60;         // px: at the end of his path, a lead blocker takes on whoever comes this close before the handoff
  const LANE = 60, LANE_LINE = 18;   // px to each side of his path a man blocking next to the line takes someone, and a lineman
  const LEAD_REACH = 26, LEAD_SPEED = 1.3, LEAD_PUSH = 1.1, LEASH = 60;   // how close his big hit lands, his run at his man, his push on the next one, how far ahead he gets
  // Receivers and tight ends blocking for a run: their line-up numbers, how far away they pick a man (px; before the ball is
  // handed off or thrown too). hold: how long a block is sure to last (ms). push: px per tick he moves his man off the runner's path.
  // The line holds for RUN_HOLD and pushes with RUN_PUSH: keep these below that, and receivers below tight ends.
  const POS_WR = 4, STALKERS = [8, 9, 10, 11], STALK_RANGE = 280, STALK_EARLY = 150, NEXT_MAN = 110;      // NEXT_MAN: how far a receiver goes for someone else once his own man is done
  const STALK = { end: { hold: 950, push: 0.3 }, receiver: { hold: 600, push: 0.12 } };
  const BACKWARD = 0.85, SIDEWAYS = 0.92;   // throw power while the QB moves that way
  const ANIM_ENGAGED = 3, ANIM_DOWN = 4;
  const MAX_DRAG = 100;          // the game's longest pull back
  const CAN_MOVE = [0, 1, 2];    // idle, set, run
  const EDGE_SIDE = { 3: -1, 4: 1 };   // line-up numbers of the two outside rushers
  const NO_ROUTE = -4;
  const SNAP_TIME = 220;         // ms the ball takes from the center to the quarterback
  const END_ZONE = 150;          // how deep in the end zone receivers turn around (the back line is 200)
  const KICKOFF = 3, KICK_WIDE = 140;   // the kind of kick, and px from the middle a kickoff is aimed at most
  // A back or tight end with his route over: the room he wants, how far from there he goes (px), ms between looks, and how fast.
  const OPEN = 60, ROAM = 90, REPICK = 450, WORK_OPEN = 0.8;
  const DEEP_ROUTES = ['route_streak', 'route_post', 'route_corner'];
  const NAMES = [
    'holder', 'state', 'master_ball', 'position', 'inum', 'anim', 'tackling', 'jdir', 'jforce', 'my_route',
    'tackle_time', 'collsize', 'xtouch', 'ytouch', 'my_route_end_dir', 'x_scrim', 'y_scrim', 'drivedir',
    'tacklecount', 'defensive_cover', 'randyards', 'bouncedist',
    'my_throw_power', 'dragdist', 'qb_rushing', 'my_route_startx', 'my_route_starty', 'my_route_point',
    'down', 'yards', 'scrimmage', 'quarter', 'minutes', 'seconds', 'audibles',
    'zvel', 'offense', 'goalline_attack', 'my_route_name', 'bounce_x', 'kicking', 'height', 'myteam', 'playerteamindex',
    ...['home', 'away'].flatMap((side) => ['helmet', 'shirt', 'sleeve', 'pants', 'logo', 'stripe', 'socks1', 'socks2']
      .map((part) => `col_${part}_${side}`).concat(`col_pants_${side}_b`)),
  ];

  const log = (...a) => console.log('[brb]', ...a);
  const read = (o, k) => { try { return o[k]; } catch (e) { return undefined; } };
  const source = (fn) => { try { const text = Function.prototype.toString.call(fn); return READABLE() ? tidy(fn, text) : text; } catch (e) { return ''; } };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const on = (name) => !!window.__brb && window.__brb.on(name);


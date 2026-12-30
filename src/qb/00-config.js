
  // ===== config ====================================================================
  const CONFIG = {
    scrambleBoost: 1,            // key-steered scramble speed vs pocket movement (1 = no boost)
    debug: true,                 // per-play diagnostic logs (set false once it works)
    discoveryTimeoutMs: 60000,   // keep looking for the game this long, then give up
    animation: {
      mode: 'speed',             // 'speed' = fps scales with QB speed, 'time' = fixed interval
      secondsPerFrame: 0.25,     // 'time' mode: one stride step every 0.25 s
      fpsPerSpeed: 8,            // 'speed' mode: fps per px/tick of QB speed
      maxFps: 20,                // 'speed' mode cap
      minSpeed: 0.1,             // below this (px/tick) the QB is stationary: frame holds
      maxDt: 0.1,                // clamp dt (s) so a tab switch can't skip frames
    },
  };

  // GML enum values used by the game's ball/player state machines.
  const STATE_LINED_UP = 0;
  const STATE_SNAPPED = 1;       // on its way to the QB
  const STATE_AIMING = 2;        // ball held by QB, dropback / aiming
  const STATE_THROWN = 3;
  const STATE_CARRIED = 5;       // ball carried by a runner (QB scramble)
  const POS_QB = 1;
  const ANIM_RUN = 2;
  const ANIM_STANCE = 11;        // throwing stance: the game zeroes drive force here

  // Game physics constants (player velocity update in the obj_player physics event).
  const DAMPING = 0.94;          // v *= 0.94 per tick -> top speed = accel * force / 0.06
  const VERTICAL = 0.75;         // vertical acceleration factor
  const ACCEL_FLOOR = 0.060125;  // game stops fatiguing below this (low-stamina speed cap)
  const fatiguePerFrame = (stamina) => 1e-4 + (11 - stamina) * 5e-5;

  // Readable names we need from the game's name table.
  const NAMES = [
    'holder', 'state', 'master_ball',                  // ball
    'position',                                        // player role
    'jdir', 'jforce', 'hspeed', 'vspeed',              // steering / velocity
    'my_accel', 'stamina', 'anim',                     // speed rating -> accel, stamina, anim state
    'sprite_index', 'image_index', 'image_xscale',     // rendering
    'x_scrim', 'drivedir',                             // controller
  ];

  // Fine if absent: flicks hold back the game's own keyboard moves (see onNativeKeys), my_route is
  // the dropback path (see cancelDropback), facing is for the joystick (see stickToSwipe).
  const OPTIONAL_NAMES = ['flickVelX', 'flickVelY', 'my_route', 'dragdist', 'kicking', 'facing'];
  const NO_ROUTE = -4;           // the game's own "no route" value (GML noone)

  // Marks a QB who became a runner. Older builds (rbmod.tech) lack it, so the mod keeps its own.
  const RUSHING = 'qb_rushing';
  const OWN_RUSHING = '__qbScrambleRushing';


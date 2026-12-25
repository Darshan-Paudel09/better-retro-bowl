
  // Many sites run a newer build that keeps the game's real names: functions are gml_Script_..., and a player's jforce is gmljforce.
  // It is the same code from the same compiler, only packed tighter. So the mod reads it as if it were written like the other build.
  const READABLE = () => typeof read(window, 'gml_Script_s_qb_run') === 'function';
  // What every GameMaker object has keeps its plain name.
  const BUILT_IN = new Set(['x', 'y', 'id', 'hspeed', 'vspeed', 'speed', 'direction', 'depth', 'visible', 'alarm', 'sprite_index', 'sprite_width',
    'sprite_height', 'image_index', 'image_speed', 'image_xscale', 'image_yscale', 'image_angle', 'image_alpha', 'image_blend', 'layer', 'object_index', 'get_mouse_x', 'get_mouse_y']);
  const readableNames = () => new Proxy({}, { get: (_, name) => (typeof name !== 'string' ? undefined : BUILT_IN.has(name) ? name : `gml${name}`) });

  // Functions some of these builds write differently, so their code can't be recognized: found by name instead.
  const BY_NAME = {
    kickIt: 'gml_Script_btn_match_kick', goForIt: 'gml_Script_btn_match_goforit', catching: 'gml_Script_s_check_ball_collision',
    setUpPlayer: 'gml_Script_s_set_skills_and_skin', teCount: 'gml_Script_s_count_players_onfield_by_position',
    offenseStars: 'gml_Script_s_get_team_offense', defenseStars: 'gml_Script_s_get_team_defense', drawSize: 'display_set_gui_size',
  };
  const named = (...names) => (READABLE() ? names.find((name) => typeof read(window, name) === 'function') : undefined);
  const findStarter = () => named('gml_Script_s_get_player_by_position_from_roster', 'gml_Script_s_get_player_by_position');   // the newest one also wants the roster, last

  // The text of a function, spaced like the other build. Strings stay as they are.
  const PARTS = /("(?:[^"\\]|\\.)*")|\bYYASSET_REF\((0x[\da-fA-F]+)\)|\((-\d+)\)|\s*([=!<>]==?|[-+*/%&|^]=|=>|&&|\|\||=)\s*|,\s*|;(?=\s*[;}])|\}\s*;|\b(if|for|switch|while)\(|\)\{/g;
  const tidied = new WeakMap();
  function tidy(fn, text) {
    if (!tidied.has(fn)) {
      tidied.set(fn, text.replace(PARTS, (all, string, asset, minus, sign, word) => (string || (asset ? String(Number(asset) & 0xffffff) : minus
        || (sign ? ` ${sign} ` : word ? `${word} (` : all[0] === ',' ? ', ' : all[0] === '}' ? '} ' : all === '){' ? ') {' : ';')))));
    }
    return tidied.get(fn);
  }
  // The newest builds take the ball away for a moment between plays. This one is in no state and held by nobody.
  const NO_BALL = Object.freeze({});

  // The star of a LEGEND team: a snarling face in blood red. One letter per pixel, colours as blue, green, red.
  // O is the outline: blue for the offense, red for the defense.
  const STAR_PAINT = { O: 'edge', K: 0x04020a, D: 0x0a0634, M: 0x0c0a56, R: 0x100c78, B: 0x1a1498, H: 0x3a34d8, Y: 0x1a8cff, E: 0x60f0ff, W: 0xe8f0f4 };
  const STAR_EDGE = { offense: 0xffe05a, defense: 0x3a34ff };
  const LEGEND_STAR = [
    '.........O.........',
    '........OHO........',
    '.......OHBRO.......',
    '.......OBRMO.......',
    'OOOOOOOHBRMMOOOOOOO',
    'OHBBBBBBRRRMMMMMMDO',
    '.OKKBBBBRRRMMMMKKO.',
    '..OKKKBBRRRMMKKKO..',
    '..OBYEKKRRMKKEYDO..',
    '...OBYEEKRKEEYDO...',
    '...OBKYYKRKYYKDO...',
    '...OBRKKRRRKKMDO...',
    '...OKWKWKWKWKWKO...',
    '..OBKWKKKKKKKWKDO..',
    '..OBKKKWKWKWKKKDO..',
    '.OBRRKKOOOOOKKMMDO.',
    '.OBROOO.....OOOMDO.',
    '.OOO...........OOO.',
  ];
  // The same rows as runs of one colour, for half stars too: [x, y, length, colour].
  const starRuns = (width) => LEGEND_STAR.flatMap((row, y) => {
    const out = [];
    for (let x = 0; x < width; x++) {
      const last = out[out.length - 1], c = STAR_PAINT[row[x]];
      if (c === undefined) continue;
      if (last && last[3] === c && last[0] + last[2] === x) last[2]++; else out.push([x, y, 1, c]);
    }
    return out;
  });
  const FULL_STAR = starRuns(19), HALF_A_STAR = starRuns(10);

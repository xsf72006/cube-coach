import type { ReasonKey } from '../core';

export const REASON_TEXT: Record<ReasonKey, string> = {
  'cross.free': 'Free the white edge from the bottom layer',
  'cross.lift': 'Lift the white edge to the top, white facing up',
  'cross.align': 'Line the edge up with its matching center',
  'cross.tuck': 'Tuck the edge into the middle layer',
  'cross.drop': 'Drop the edge down into the white cross',
  'corner.free': 'Pop the white corner out of the bottom layer',
  'corner.align': 'Bring the corner above its home slot',
  'corner.insert': 'Repeat the 4-move dance until the corner clicks in',
  'middle.eject': 'Push the stuck edge back up to the top layer',
  'middle.align': "Match the edge's side color with its center",
  'middle.insert': 'Send the edge down into the middle layer',
  'yellowCross.setup': 'Turn the top to set up the yellow-cross pattern',
  'yellowCross.dance': 'Do the 6-move dance to grow the yellow cross',
  'yellowEdges.align': 'Turn the top to line up matching edges',
  'yellowEdges.cycle': 'Cycle the yellow edges toward home',
  'yellowCorners.cycle': 'Cycle the yellow corners toward their slots',
  'orient.twist': 'Repeat the 4 moves — the cube will look messy, trust it',
  'orient.next': 'Turn the top to bring the next corner in',
  'orient.final': 'One last turn to line everything up',
};

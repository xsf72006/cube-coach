import type { Face } from '../core';

/** Standard cube sticker palette — deliberately OUTSIDE the design-system
    tokens (spec): these are the puzzle's own six colors. */
export const STICKER_HEX: Record<Face, number> = {
  U: 0xffd500, // yellow
  D: 0xf4f4f4, // white
  F: 0x009b48, // green
  B: 0x0046ad, // blue
  R: 0xb71234, // red
  L: 0xff8c00, // orange
};
export const PLASTIC_HEX = 0x14120d;

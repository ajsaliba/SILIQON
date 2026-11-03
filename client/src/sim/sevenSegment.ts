/** Active-low patterns {g,f,e,d,c,b,a} for 0-F, as in hex7seg in the test design. */
const HEX_PATTERNS = [
  0b1000000, 0b1111001, 0b0100100, 0b0110000, 0b0011001, 0b0010010, 0b0000010, 0b1111000,
  0b0000000, 0b0010000, 0b0001000, 0b0000011, 0b1000110, 0b0100001, 0b0000110, 0b0001110,
];

export function hex7seg(digit: number): number {
  return HEX_PATTERNS[digit & 0xf];
}

/** All segments dark (every active-low line driven high). */
export const SEG_BLANK = 0b1111111;

/** Best-effort reverse lookup of a pattern to a hex digit, for the I/O monitor. */
export function decodeSeg(pattern: number): string {
  const i = HEX_PATTERNS.indexOf(pattern & 0x7f);
  if (i >= 0) return i.toString(16).toUpperCase();
  if ((pattern & 0x7f) === SEG_BLANK) return " ";
  return "?";
}

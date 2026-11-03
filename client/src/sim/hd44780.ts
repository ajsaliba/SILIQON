/**
 * Behavioural model of the HD44780 controller inside the DE2-115's 16x2 LCD
 * module. It accepts the same byte writes the FPGA makes on LCD_DATA with
 * LCD_RS selecting instruction (0) or data (1).
 */
export class Hd44780 {
  /** 80 bytes of display RAM: line 1 at 0x00-0x27, line 2 at 0x40-0x67. */
  readonly ddram = new Uint8Array(80).fill(0x20);
  /** Eight user-defined 5x8 characters (codes 0x00-0x07). */
  readonly cgram = new Uint8Array(64);

  displayOn = false;
  cursorOn = false;
  blinkOn = false;
  twoLines = false;
  private address = 0;
  private addressingCgram = false;
  private increment = true;
  private shiftDisplay = false;
  /** Horizontal display shift, in characters. */
  private shift = 0;
  /** Bumps on every visible change so the UI can skip re-rendering. */
  version = 0;

  /** Called when the board loses power: the module comes up blank. */
  powerOff(): void {
    this.ddram.fill(0x20);
    this.cgram.fill(0);
    this.displayOn = this.cursorOn = this.blinkOn = this.twoLines = false;
    this.address = this.shift = 0;
    this.addressingCgram = false;
    this.increment = true;
    this.shiftDisplay = false;
    this.version++;
  }

  write(rs: 0 | 1, byte: number): void {
    byte &= 0xff;
    if (rs === 1) this.writeData(byte);
    else this.instruction(byte);
    this.version++;
  }

  private instruction(b: number): void {
    if (b & 0x80) {
      this.addressingCgram = false;
      this.address = this.normalizeDdram(b & 0x7f);
    } else if (b & 0x40) {
      this.addressingCgram = true;
      this.address = b & 0x3f;
    } else if (b & 0x20) {
      this.twoLines = (b & 0x08) !== 0;
    } else if (b & 0x10) {
      // Cursor or display shift.
      const right = (b & 0x04) !== 0;
      if (b & 0x08) this.shift += right ? 1 : -1;
      else this.moveAddress(right ? 1 : -1);
    } else if (b & 0x08) {
      this.displayOn = (b & 0x04) !== 0;
      this.cursorOn = (b & 0x02) !== 0;
      this.blinkOn = (b & 0x01) !== 0;
    } else if (b & 0x04) {
      this.increment = (b & 0x02) !== 0;
      this.shiftDisplay = (b & 0x01) !== 0;
    } else if (b & 0x02) {
      this.addressingCgram = false;
      this.address = 0;
      this.shift = 0;
    } else if (b & 0x01) {
      this.ddram.fill(0x20);
      this.addressingCgram = false;
      this.address = 0;
      this.shift = 0;
      this.increment = true;
    }
  }

  private writeData(b: number): void {
    if (this.addressingCgram) {
      this.cgram[this.address] = b & 0x1f;
      this.address = (this.address + (this.increment ? 1 : -1)) & 0x3f;
      return;
    }
    this.ddram[this.ddramIndex(this.address)] = b;
    this.moveAddress(this.increment ? 1 : -1);
    if (this.shiftDisplay) this.shift += this.increment ? -1 : 1;
  }

  private moveAddress(delta: number): void {
    const line = this.address >= 0x40 ? 0x40 : 0;
    const col = (this.address - line + delta + 40) % 40;
    this.address = line + col;
  }

  private normalizeDdram(addr: number): number {
    if (addr >= 0x40) return 0x40 + ((addr - 0x40) % 40);
    return addr % 40;
  }

  private ddramIndex(addr: number): number {
    return addr >= 0x40 ? 40 + (addr - 0x40) : addr;
  }

  /** Character codes currently visible in the 16 columns of `row` (0 or 1). */
  visibleRow(row: 0 | 1): number[] {
    if (!this.displayOn || (row === 1 && !this.twoLines)) return new Array(16).fill(0x20);
    const base = row === 0 ? 0 : 40;
    return Array.from({ length: 16 }, (_, col) => {
      const c = (((col + this.shift) % 40) + 40) % 40;
      return this.ddram[base + c];
    });
  }

  /** Visible text as plain strings, for logs and tests. */
  text(): [string, string] {
    const toStr = (codes: number[]) =>
      codes.map((c) => (c >= 0x20 && c < 0x7f ? String.fromCharCode(c) : "·")).join("");
    return [toStr(this.visibleRow(0)), toStr(this.visibleRow(1))];
  }
}

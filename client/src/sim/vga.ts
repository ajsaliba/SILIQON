/**
 * What the monitor on the VGA port receives. Designs write pixels into the
 * frame and set `synced` while they produce valid HS/VS timing; the monitor
 * shows "No signal" otherwise.
 */
export class VgaFramebuffer {
  readonly width = 640;
  readonly height = 480;
  readonly pixels = new Uint8ClampedArray(this.width * this.height * 4);
  synced = false;
  mode = "640x480 @ 60 Hz";
  /** Bumps whenever the picture or sync state changes. */
  version = 0;

  setSynced(synced: boolean): void {
    if (this.synced !== synced) {
      this.synced = synced;
      this.version++;
    }
  }

  /** Repaint every active pixel from `color(x, y)` → 0xRRGGBB. */
  paint(color: (x: number, y: number) => number): void {
    const p = this.pixels;
    let i = 0;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const c = color(x, y);
        p[i++] = (c >> 16) & 0xff;
        p[i++] = (c >> 8) & 0xff;
        p[i++] = c & 0xff;
        p[i++] = 0xff;
      }
    }
    this.version++;
  }
}

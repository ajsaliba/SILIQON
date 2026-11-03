# Assumptions and sources

Every number or behaviour the simulator assumes, and where it comes from. 🔴 = assumed (no source, chosen to look right)
· 🟡 = simplified from a source · ✅ = taken from a source as is.

## Sources
- **DE2-115 User Manual** (Terasic, v1.02) and **System CD** v3.0.6 (`DE2-115_v.3.0.6_SystemCD.zip`, git-ignored): board
  facts, figures, `DE2_115_pin_assignments.csv`, IR key codes (Table 6-3), the board photo (Figure 2-1).
- **Cyclone IV Device Handbook** (Altera/Intel, on the System CD): device resources (Tables 1-1, 1-3, 1-6, 8-2), I/O banks
  (chapter 6), configuration (chapter 8).
- **HD44780U datasheet** (Hitachi): LCD instruction set, DDRAM/CGRAM layout, A00 character ROM.

## The board
| Assumption | Value | Status |
|---|---|---|
| System clock | `CLOCK_50` = 50 MHz | ✅ manual |
| Assigned FPGA pins | 525 | ✅ pin CSV |
| Push-buttons | debounced (Schmitt triggers), active low | ✅ manual |
| Slide switches | no bounce modelled; up = 1 | 🟡 the switches do bounce; designs that care must debounce |
| Configuration time (power-up or JTAG to CONF_DONE) | 450 ms of simulated time | 🔴 typical order of magnitude for a ~28.6 Mbit bitstream over AS; not measured |
| SW19 | RUN = configure from EPCS64 at power-up, JTAG allowed; PROG = write EPCS64 | ✅ manual |
| The board ships with the test design in its EPCS64 | — | 🔴 a convenience so the simulator starts with something running |
| LCD after power loss | blank; keeps state across an FPGA reset | ✅ HD44780 behaviour |
| IR frame length | ~68 ms (lead code + 32 bits + end) | 🟡 NEC protocol timing, rounded |
| IR key codes | manual Table 6-3 | ✅ |

## The simulation
| Assumption | Value | Status |
|---|---|---|
| Time step | one `step()` per animation frame, cycles = elapsed time × speed × 50 MHz | ✅ by design (D2) |
| Longest frame gap | 100 ms (longer gaps, e.g. a background tab, are clamped) | 🔴 avoids a jump after a tab switch |
| Snapshot publish rate | on every visible change, at least every 250 ms | 🔴 UI smoothness vs. renders |
| Speeds | 0.1×, 0.25×, 0.5×, 1×, 2× | 🔴 |
| VGA | a framebuffer plus a `synced` flag; no analogue timing | 🟡 the test design's 640 × 480 @ 60 Hz timing is in the Verilog, the model sets `synced` |

## The bring-up design (`siliqon_test`)
| Number | Value | Status |
|---|---|---|
| Scanner step | every 5,000,000 cycles (0.1 s) | ✅ `TICK_DIV` in the Verilog |
| Heartbeat | toggles every 25,000,000 cycles (1 Hz blink) | ✅ `BEAT_DIV` |
| ALU width | 8-bit operands, 16-bit result, wraps | ✅ Verilog |
| VGA | 640 × 480 @ 60 Hz, 25 MHz pixel enable, H 640/16/96/48, V 480/10/2/33 | ✅ VESA timing in the Verilog |

## The site
| Assumption | Value | Status |
|---|---|---|
| Header height | 72 px | 🔴 design choice |
| Hero video | 10 s, 1080p, ~4.4 MB | 🔴 design choice: loops without feeling repetitive, loads fast on broadband |
| API cache | `max-age=300` for reference data | 🔴 data changes only with a deploy |

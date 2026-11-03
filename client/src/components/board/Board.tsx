import { useCallback, useMemo } from "react";
import { simulator, type SimSnapshot } from "../../sim/simulator";
import { Hotspot, LcdGlass, LedGlow, OverlayDefs, PushButton, SevenSegment, SlideSwitch } from "./parts";

/*
 * The board is a real top-view photograph of a DE2-115 (manual Figure 2-1,
 * annotations removed) at 976 x 730. Every live element below is positioned
 * in that photo's pixel space, measured against the actual parts.
 */
export const BOARD_W = 976;
export const BOARD_H = 730;
export const BOARD_PHOTO = "/board/de2-115-top.jpg";

const SW_X = (i: number) => 621 - 32.75 * i; // SW0 on the right, SW17 on the left
const SW_TOP = 649;
const SW_H = 66;
const LEDR_X = (i: number) => 617 - 32.2 * i;
const LEDG_X = (i: number) => 875 - 32.1 * i;
const LED_Y = 629;
const KEY_X = [879, 815, 750, 687.5]; // KEY0..KEY3
const KEY_Y = 685;

/** HEX0..HEX7 digit boxes [x, width] inside the three display packages. */
const HEX_BOX: [number, number][] = [
  [396, 34], [360, 34], [323, 34], [287, 34], [195, 34], [158, 34], [87, 34], [51, 34],
];
const HEX_Y = 543;
const HEX_H = 57;
/** Display packages, painted so every digit renders from the same base. */
const HEX_PACKAGES: [number, number][] = [
  [47, 77], [154, 78], [283, 151],
];

/** Static parts: id → [label, x, y, w, h]. */
const PARTS: [string, string, number, number, number, number][] = [
  ["usb-blaster", "USB-Blaster port (J9)", 40, 12, 56, 78],
  ["usb", "USB device / host ports", 108, 12, 140, 78],
  ["audio", "Audio jacks: MIC / LINE IN / LINE OUT", 254, 12, 142, 66],
  ["video-in", "Composite video input (J12)", 404, 14, 52, 66],
  ["vga", "VGA output (J13)", 466, 4, 152, 102],
  ["enet", "Gigabit Ethernet ports", 620, 4, 178, 104],
  ["rs232", "RS-232 port (J6)", 800, 4, 146, 84],
  ["ps2", "PS/2 port (J7)", 926, 70, 50, 70],
  ["dc-jack", "12 V DC input (J1)", 4, 92, 72, 44],
  ["max2", "MAX II EPM240 (USB-Blaster)", 205, 124, 82, 72],
  ["wm8731", "WM8731 audio CODEC", 392, 132, 38, 36],
  ["adv7180", "ADV7180 TV decoder", 455, 132, 38, 36],
  ["adv7123", "ADV7123 video DAC", 538, 128, 52, 52],
  ["enet", "88E1111 Ethernet PHYs", 620, 146, 156, 52],
  ["usb", "Cypress USB host/device controller", 380, 170, 52, 56],
  ["jumpers", "Configuration jumpers JP6 / JP7", 310, 254, 112, 32],
  ["exio", "14-pin GPIO header (JP4)", 16, 338, 28, 62],
  ["fpga", "Cyclone IV E EP4CE115F29C7", 604, 294, 142, 138],
  ["sdram", "SDRAM 2 x 64 MB", 438, 383, 110, 140],
  ["sram", "SRAM 2 MB (ISSI)", 568, 509, 98, 62],
  ["flash", "Flash 8 MB (S29GL064N)", 699, 509, 98, 72],
  ["osc", "50 MHz oscillator", 656, 460, 46, 34],
  ["gpio", "40-pin GPIO expansion header (JP5)", 833, 208, 54, 280],
  ["hsmc", "HSMC connector (J8)", 915, 204, 56, 290],
  ["sma", "SMA clock out (J15) / in (J16)", 932, 534, 40, 100],
];

interface BoardProps {
  snap: SimSnapshot;
  selected: string | null;
  onSelect: (id: string) => void;
  /** Hide hotspot outlines and interaction (used for decorative copies). */
  interactive?: boolean;
}

export function Board({ snap, selected, onSelect, interactive = true }: BoardProps) {
  const powered = snap.power !== "off";
  const { outputs, inputs } = snap;
  const sel = (id: string) => selected === id;

  const pressKey = useCallback(
    (i: number) => (down: boolean) => {
      simulator.setKey(i, down);
      if (down) onSelect("key");
    },
    [onSelect],
  );
  const keyHandlers = useMemo(() => [0, 1, 2, 3].map((i) => pressKey(i)), [pressKey]);

  return (
    <svg
      viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
      className={`block h-auto w-full select-none ${interactive ? "" : "pointer-events-none"}`}
      role="group"
      aria-label="DE2-115 board"
    >
      <OverlayDefs />
      <image href={BOARD_PHOTO} x={0} y={0} width={BOARD_W} height={BOARD_H} preserveAspectRatio="none" />

      {/* Board-off dimming: the photo is lit; a powered-off board reads slightly flatter. */}
      {!powered && <rect width={BOARD_W} height={BOARD_H} fill="#0b1724" opacity={0.12} pointerEvents="none" />}

      {PARTS.map(([id, label, x, y, w, h], i) => (
        <Hotspot key={i} label={label} x={x} y={y} w={w} h={h} selected={sel(id)} onActivate={() => onSelect(id)} />
      ))}

      {/* --------------------------------------------------------- LCD */}
      <Hotspot label="16x2 character LCD" x={74} y={378} w={332} h={110} selected={sel("lcd")} onActivate={() => onSelect("lcd")}>
        <LcdGlass x={84} y={390} w={312} h={80} rows={snap.lcd.rows} cgram={snap.lcd.cgram} on={snap.lcd.on} powered={powered} />
      </Hotspot>

      {/* --------------------------------------------------------- 7-segment */}
      <Hotspot label="7-segment displays HEX7..HEX0" x={47} y={540} w={387} h={62} selected={sel("hex")} onActivate={() => onSelect("hex")}>
        {HEX_PACKAGES.map(([x, w]) => (
          <rect key={x} x={x} y={540} width={w} height={62} fill="url(#seg-face)" pointerEvents="none" />
        ))}
        {HEX_BOX.map(([x, w], i) => (
          <SevenSegment key={i} x={x} y={HEX_Y} w={w} h={HEX_H} pattern={outputs.hex[i]} />
        ))}
      </Hotspot>

      {/* --------------------------------------------------------- LEDs */}
      <Hotspot label="Red LEDs LEDR17..LEDR0" x={58} y={LED_Y - 9} w={570} h={18} selected={sel("ledr")} onActivate={() => onSelect("ledr")}>
        {Array.from({ length: 18 }, (_, i) => (
          <LedGlow key={i} cx={LEDR_X(i)} cy={LED_Y} on={((outputs.ledr >> i) & 1) === 1} color="red" />
        ))}
      </Hotspot>
      <Hotspot label="Green LEDs LEDG7..LEDG0" x={640} y={LED_Y - 9} w={246} h={18} selected={sel("ledg")} onActivate={() => onSelect("ledg")}>
        {Array.from({ length: 8 }, (_, i) => (
          <LedGlow key={i} cx={LEDG_X(i)} cy={LED_Y} on={((outputs.ledg >> i) & 1) === 1} color="green" />
        ))}
      </Hotspot>
      <Hotspot label="LEDG8" x={253} y={562} w={14} h={20} selected={sel("ledg")} onActivate={() => onSelect("ledg")}>
        <LedGlow cx={260} cy={572} on={((outputs.ledg >> 8) & 1) === 1} color="green" />
      </Hotspot>

      {/* --------------------------------------------------------- inputs */}
      {Array.from({ length: 18 }, (_, i) => (
        <SlideSwitch
          key={i}
          cx={SW_X(i)}
          top={SW_TOP}
          height={SW_H}
          up={((inputs.sw >> i) & 1) === 1}
          label={`SW${i}`}
          selected={sel("sw")}
          onToggle={() => {
            simulator.toggleSwitch(i);
            onSelect("sw");
          }}
        />
      ))}
      {KEY_X.map((x, i) => (
        <PushButton
          key={i}
          cx={x}
          cy={KEY_Y}
          size={50}
          pressed={((inputs.key >> i) & 1) === 0}
          label={`KEY${i}`}
          selected={sel("key")}
          onPress={keyHandlers[i]}
        />
      ))}

      <Hotspot
        label={`Power switch: ${powered ? "ON" : "OFF"}`}
        x={8}
        y={138}
        w={36}
        h={36}
        selected={sel("power")}
        onActivate={() => {
          simulator.togglePower();
          onSelect("power");
        }}
      >
        {powered && <circle cx={25} cy={155} r={13} fill="#000" opacity={0.28} pointerEvents="none" />}
      </Hotspot>

      <Hotspot
        label={`SW19 RUN/PROG: ${snap.runProg}`}
        x={10}
        y={601}
        w={26}
        h={42}
        selected={sel("runprog")}
        onActivate={() => {
          simulator.setRunProg(snap.runProg === "RUN" ? "PROG" : "RUN");
          onSelect("runprog");
        }}
      >
        <g pointerEvents="none">
          <rect x={14} y={604} width={18} height={36} rx={1.5} fill="#1b1c1f" />
          <rect x={19} y={607} width={8} height={30} fill="#060607" />
          <rect x={16} y={snap.runProg === "RUN" ? 607 : 622} width={14} height={15} rx={1} fill="url(#lever)" style={{ transition: "y 90ms" }} />
        </g>
      </Hotspot>

      <Hotspot label="IR receiver (U21)" x={946} y={656} w={28} h={26} selected={sel("ir")} onActivate={() => onSelect("ir")}>
        {snap.irActive && <circle cx={960} cy={668} r={20} fill="url(#halo-ir)" style={{ mixBlendMode: "screen" }} pointerEvents="none" />}
      </Hotspot>

    </svg>
  );
}

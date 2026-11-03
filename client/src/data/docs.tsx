import type { ComponentType } from "react";
import { Link } from "react-router-dom";
import { Callout, Code, H2, OL, P, Pins, Stats, Table, TryIt, UL } from "../components/docs/blocks";
import { BlockDiagram } from "../components/docs/BlockDiagram";
import { PinExplorer } from "../components/docs/PinExplorer";
import { TestDesignDoc } from "../components/docs/TestDesignDoc";
import { useApi } from "../lib/api";

export interface DocSection {
  id: string;
  title: string;
  /** One-line description shown under the title and in search. */
  lead: string;
  Body: ComponentType;
}

export interface DocGroup {
  title: string;
  sections: DocSection[];
}

export const DOC_GROUPS: DocGroup[] = [
  {
    title: "Getting started",
    sections: [
      {
        id: "overview",
        title: "DE2-115 overview",
        lead: "A Cyclone IV E development and education board with almost every peripheral a digital-design course needs.",
        Body: () => (
          <>
            <P>
              The Terasic DE2-115 is built around an Altera (now Intel) Cyclone IV E <Code>EP4CE115F29C7</Code> FPGA. Every
              peripheral on the board — switches, LEDs, displays, memories, audio, video and network interfaces — is wired
              straight to FPGA pins, so the design you load decides what the board does.
            </P>
            <Stats
              items={[
                ["114,480", "Logic elements"],
                ["3,888 Kb", "Embedded memory"],
                ["128 MB", "SDRAM"],
                ["27", "User LEDs"],
              ]}
            />
            <H2>What's on the board</H2>
            <UL
              items={[
                "Cyclone IV EP4CE115 FPGA with an EPCS64 serial configuration device",
                "On-board USB-Blaster supporting JTAG and Active Serial (AS) programming",
                "2 MB SRAM, 2 x 64 MB SDRAM, 8 MB Flash, 32 Kb EEPROM and an SD card socket",
                "18 slide switches, 4 debounced push-buttons, 18 red and 9 green LEDs, eight 7-segment displays",
                "16x2 character LCD module",
                "24-bit audio CODEC with mic-in, line-in and line-out",
                "VGA output through a triple 8-bit video DAC, plus an NTSC/PAL/SECAM TV decoder",
                "Two Gigabit Ethernet ports, USB host and device, RS-232, PS/2 and an IR receiver",
                "40-pin GPIO expansion header, HSMC connector, 14-pin GPIO header and SMA clock in/out",
                "Three 50 MHz clock inputs from one oscillator",
              ]}
            />
            <H2>About SILIQON</H2>
            <P>
              SILIQON is an FPGA gaming project for this board: a two-player arithmetic battle built on ALU operations, IR
              controls, real-time timers and VGA graphics. This site is both its hardware reference and a digital twin of
              the board — open the <Link className="text-brand-500 hover:underline" to="/simulator">simulator</Link> to use the
              switches, buttons and displays exactly as you would on the bench.
            </P>
            <TryIt component="fpga">Power the board and explore every component.</TryIt>
          </>
        ),
      },
      {
        id: "specs",
        title: "Specifications",
        lead: "Device, memory, connectivity and clock details from the user manual, section 2.2.",
        Body: () => (
          <>
            <H2>FPGA device</H2>
            <Table
              head={["Parameter", "Value"]}
              rows={[
                ["Device", "Cyclone IV E EP4CE115F29C7 (780-pin FBGA)"],
                ["Logic elements", "114,480"],
                ["M9K memory blocks", "432"],
                ["Embedded memory", "3,888 Kbits"],
                ["Embedded 18x18 multipliers", "266"],
                ["PLLs", "4"],
              ]}
            />
            <H2>Configuration</H2>
            <UL items={["JTAG and AS mode configuration", "EPCS64 serial configuration device", "On-board USB-Blaster circuitry"]} />
            <H2>Memory</H2>
            <Table
              head={["Device", "Organisation", "Notes"]}
              rows={[
                ["SDRAM", "128 MB (32M x 32 bit)", "Two 64 MB x16 devices, shared address/control"],
                ["SRAM", "2 MB (1M x 16)", "ISSI, ~125 MHz"],
                ["Flash", "8 MB (4M x 16)", "Used in 8-bit (byte) mode"],
                ["EEPROM", "32 Kb", "24LC32A on I2C"],
                ["SD card", "—", "SPI and 4-bit SD mode"],
              ]}
            />
            <H2>Connectors and I/O</H2>
            <Table
              head={["Interface", "Details"]}
              rows={[
                ["Ethernet", "2 x 10/100/1000 Mbps, Marvell 88E1111 (RGMII / MII)"],
                ["USB", "Type A host + type B device, ISP1362 (later revisions: CY7C67200), USB 2.0 full/low speed"],
                ["Video", "VGA out (ADV7123 triple DAC), TV-in (ADV7180)"],
                ["Audio", "WM8731 24-bit CODEC, mic-in, line-in, line-out"],
                ["Serial", "RS-232 DB9 with flow control, PS/2 mouse/keyboard"],
                ["Expansion", "40-pin GPIO (JP5), HSMC (J8), 14-pin GPIO (JP4); 3.3/2.5/1.8/1.5 V selectable"],
                ["Clock", "Three 50 MHz inputs, SMA clock in and out"],
                ["Display", "16x2 character LCD, eight 7-segment digits"],
                ["Switches & indicators", "18 slide switches, 4 push-buttons, 18 red + 9 green LEDs"],
                ["Other", "Infrared receiver, 12 V DC input with LM3150 step-down regulators"],
              ]}
            />
          </>
        ),
      },
      {
        id: "fpga",
        title: "Cyclone IV E FPGA",
        lead: "The EP4CE115F29C7 at the centre of the board: resources, architecture and I/O banks.",
        Body: FpgaSummary,
      },
      {
        id: "block-diagram",
        title: "Block diagram",
        lead: "Every peripheral connects directly to the FPGA, so the design you load decides how they are used.",
        Body: () => (
          <>
            <P>
              The diagram follows manual Figure 2-3. Numbers show how many FPGA pins each interface uses. Interfaces on the
              GPIO and HSMC connectors have adjustable I/O voltage.
            </P>
            <BlockDiagram />
          </>
        ),
      },
      {
        id: "power-up",
        title: "Power-up",
        lead: "How to bring the board up and what the factory configuration shows.",
        Body: () => (
          <>
            <OL
              items={[
                "Connect the USB cable from the host computer to the USB-Blaster port (install the USB-Blaster driver if needed).",
                "Make sure the red ON/OFF switch is off before connecting the 12 V adapter.",
                "Connect a VGA monitor and a headset on line-out if you want to see and hear the demo.",
                <>Set the RUN/PROG switch <Code>SW19</Code> to RUN. PROG is only used for AS-mode programming.</>,
                "Press the power switch. The FPGA loads its configuration from the EPCS64 automatically.",
              ]}
            />
            <Callout title="Factory configuration">
              The DE2-115 ships with a demo that flashes all LEDs, cycles the 7-segment displays through 0–F, shows
              “Welcome to the Altera DE2-115” on the LCD, draws an image on VGA and plays a 1 kHz tone with SW17 down.
            </Callout>
            <Callout title="In SILIQON">
              The simulated EPCS64 holds the SILIQON test design instead, so powering on runs <Code>siliqon_test</Code>. A
              blue PWR LED next to the power switch shows that the board is on, and the FPGA package shows{" "}
              <Code>CONF_DONE</Code> once the bitstream is loaded.
            </Callout>
            <TryIt component="power">Toggle the power switch and watch the configuration sequence.</TryIt>
          </>
        ),
      },
      {
        id: "simulator-guide",
        title: "Using the simulator",
        lead: "How the SILIQON digital twin behaves and how to drive it.",
        Body: () => (
          <>
            <H2>Interacting with the board</H2>
            <Table
              head={["Part", "Mouse", "Keyboard"]}
              rows={[
                ["Slide switches SW0–SW17", "Click to toggle", "0–9 toggle SW0–SW9"],
                ["Push-buttons KEY0–KEY3", "Press and hold", "Hold Z X C V (KEY3 … KEY0)"],
                ["Power switch", "Click", "P"],
                ["RUN/PROG (SW19)", "Click", "—"],
                ["IR remote", "Click a button", "—"],
                ["Any chip or connector", "Click to inspect", "Tab + Enter"],
                ["Clock", "Pause / speed in the toolbar", "Space"],
              ]}
            />
            <H2>Timing</H2>
            <P>
              The simulator converts wall-clock time into <Code>CLOCK_50</Code> cycles: at 1x, one real second is 50,000,000
              cycles. Counters, the LCD controller and the VGA timing therefore run at their real rates. You can slow the
              clock down to 0.1x to watch fast events, or pause it entirely.
            </P>
            <H2>Programming</H2>
            <UL
              items={[
                <>
                  <b>Program FPGA (JTAG)</b> loads the design directly into the FPGA. It needs <Code>SW19</Code> in RUN and is lost at
                  power-off, like a <Code>.sof</Code> download.
                </>,
                <>
                  <b>Program EPCS64 (AS)</b> writes the design into the serial configuration device. It needs <Code>SW19</Code> in
                  PROG; switch back to RUN and power-cycle to load it, like a <Code>.pof</Code>.
                </>,
                "With SW19 in PROG at power-up, the FPGA stays unconfigured — just like the real board.",
              ]}
            />
            <H2>How designs plug in</H2>
            <P>
              A design is anything that implements the <Code>DesignInstance</Code> interface in{" "}
              <Code>client/src/sim/types.ts</Code>: it receives the input pin levels (<Code>SW</Code>, <Code>KEY</Code>) and
              a number of clock cycles, and reports the output pins (<Code>LEDR</Code>, <Code>LEDG</Code>, <Code>HEX0–7</Code>).
              The LCD and VGA monitor are modelled as separate chips that the design writes to. Today the test design is a
              cycle-level TypeScript model of its Verilog; a Verilog simulation engine can implement the same interface later.
            </P>
          </>
        ),
      },
    ],
  },
  {
    title: "Configuration",
    sections: [
      {
        id: "configuration",
        title: "Configuring the FPGA",
        lead: "JTAG for quick, volatile downloads; Active Serial to store a design in the EPCS64.",
        Body: () => (
          <>
            <P>
              The board's EPCS64 holds configuration data that the Cyclone IV E loads every time power is applied. Quartus II
              can reconfigure the FPGA at any time, or rewrite the non-volatile data in the EPCS64.
            </P>
            <H2>JTAG programming (.sof)</H2>
            <OL
              items={[
                "Make sure the board is powered.",
                <>Set <Code>SW19</Code> to RUN.</>,
                "Connect the USB cable to the USB-Blaster port.",
                <>Program the FPGA from the Quartus II Programmer with a <Code>.sof</Code> file. The configuration is lost at power-off.</>,
              ]}
            />
            <H2>Active Serial programming (.pof)</H2>
            <OL
              items={[
                "Make sure the board is powered and connected over USB.",
                <>Set <Code>SW19</Code> to PROG.</>,
                <>Program the EPCS64 from the Quartus II Programmer with a <Code>.pof</Code> file.</>,
                <>Set <Code>SW19</Code> back to RUN and power-cycle the board to load the new configuration.</>,
              ]}
            />
            <H2>JTAG chain (JP3)</H2>
            <Table
              head={["JP3", "Effect"]}
              rows={[
                ["Short pins 1–2", "HSMC JTAG disabled — only the on-board Cyclone IV E is in the chain"],
                ["Short pins 2–3", "HSMC JTAG enabled — a device on an HSMC daughter card joins the chain"],
              ]}
            />
            <H2>Other jumpers</H2>
            <Table
              head={["Jumper", "Purpose", "Default"]}
              rows={[
                ["JP1 / JP2", "ENET0 / ENET1 PHY mode: pins 1–2 RGMII, pins 2–3 MII", "RGMII"],
                ["JP6", "GPIO (JP5) I/O voltage: 1.5 / 1.8 / 2.5 / 3.3 V", "3.3 V"],
                ["JP7", "HSMC I/O voltage: 1.5 / 1.8 / 2.5 / 3.3 V", "2.5 V"],
              ]}
            />
            <TryIt component="runprog">Flip SW19 and use the Program buttons in the toolbar.</TryIt>
          </>
        ),
      },
      {
        id: "test-design",
        title: "SILIQON test design",
        lead: "The Verilog loaded into the simulated EPCS64, and how the simulator reproduces it.",
        Body: TestDesignDoc,
      },
    ],
  },
  {
    title: "User I/O",
    sections: [
      {
        id: "switches",
        title: "Switches and push-buttons",
        lead: "18 level-sensitive slide switches and 4 debounced, active-low push-buttons.",
        Body: () => (
          <>
            <H2>Push-buttons</H2>
            <P>
              The four push-buttons <Code>KEY0</Code>–<Code>KEY3</Code> are debounced with a Schmitt trigger (74HC245) and
              connected directly to the FPGA. Each provides a <b>high</b> level when released and a <b>low</b> level while
              pressed. Because they are debounced, they are safe to use as clock or reset inputs.
            </P>
            <H2>Slide switches</H2>
            <P>
              The 18 slide switches are <b>not</b> debounced and are meant for level-sensitive data inputs. DOWN (closest to
              the board edge) gives logic 0; UP gives logic 1.
            </P>
            <Callout kind="warn" title="I/O standard">
              The switch and button pins sit in banks whose voltage depends on JP7. Use the generated pin assignments rather
              than setting I/O standards by hand.
            </Callout>
            <TryIt component="sw" />
            <Pins group="Slide Switches" />
            <Pins group="Push-buttons" />
          </>
        ),
      },
      {
        id: "leds",
        title: "LEDs",
        lead: "27 user LEDs driven directly by FPGA pins: logic 1 turns an LED on.",
        Body: () => (
          <>
            <P>
              Eighteen red LEDs sit above the slide switches, and eight green LEDs above the push-buttons. The ninth green LED,{" "}
              <Code>LEDG8</Code>, sits between the 7-segment display groups. Driving a pin high turns its LED on.
            </P>
            <TryIt component="ledr" />
            <Pins group="LEDs" />
          </>
        ),
      },
      {
        id: "seven-segment",
        title: "7-segment displays",
        lead: "Eight common-anode digits with active-low segments.",
        Body: () => (
          <>
            <P>
              The eight displays are arranged as two pairs (<Code>HEX7·HEX6</Code>, <Code>HEX5·HEX4</Code>) and a group of four
              (<Code>HEX3</Code>–<Code>HEX0</Code>). Segments are common anode: drive a segment <b>low</b> to light it. Each
              digit's segments are indexed 0–6 as a, b, c, d, e, f, g. The decimal points are not connected.
            </P>
            <SegmentLegend />
            <Table
              head={["Digit", "Pattern {g,f,e,d,c,b,a}", "Digit", "Pattern"]}
              mono={[1, 3]}
              rows={[
                ["0", "1000000", "8", "0000000"],
                ["1", "1111001", "9", "0010000"],
                ["2", "0100100", "A", "0001000"],
                ["3", "0110000", "b", "0000011"],
                ["4", "0011001", "C", "1000110"],
                ["5", "0010010", "d", "0100001"],
                ["6", "0000010", "E", "0000110"],
                ["7", "1111000", "F", "0001110"],
              ]}
            />
            <TryIt component="hex" />
            <Pins group="7-Segment Displays" />
          </>
        ),
      },
      {
        id: "lcd",
        title: "16x2 LCD module",
        lead: "HD44780-compatible character LCD on an 8-bit parallel bus.",
        Body: () => (
          <>
            <P>
              The LCD module has a built-in HD44780 controller and font ROM. The FPGA writes instructions (<Code>LCD_RS</Code> = 0)
              and characters (<Code>LCD_RS</Code> = 1) on <Code>LCD_DATA[7:0]</Code>; a byte is latched on the falling edge of{" "}
              <Code>LCD_EN</Code>. <Code>LCD_RW</Code> selects write (0) or read (1).
            </P>
            <Callout kind="warn">The current DE2-115 LCD modules have no backlight, so <Code>LCD_BLON</Code> should not be used.</Callout>
            <H2>Common instructions</H2>
            <Table
              head={["Byte", "Instruction", "Execution time"]}
              mono={[0]}
              rows={[
                ["0x01", "Clear display, cursor home", "1.52 ms"],
                ["0x02", "Return home", "1.52 ms"],
                ["0x06", "Entry mode: increment, no shift", "37 µs"],
                ["0x0C", "Display on, cursor off, blink off", "37 µs"],
                ["0x38", "Function set: 8-bit bus, 2 lines, 5x8 font", "37 µs"],
                ["0x80 | addr", "Set DDRAM address (line 1 = 0x00, line 2 = 0x40)", "37 µs"],
                ["0x40 | addr", "Set CGRAM address (custom characters)", "37 µs"],
              ]}
            />
            <Callout title="In SILIQON">
              The simulator models the HD44780 itself — DDRAM, CGRAM, display shift and the A00 character ROM — so any design
              that issues the right byte sequence will show text, and one that doesn't initialise the display will leave it blank.
            </Callout>
            <TryIt component="lcd" />
            <Pins group="LCD Module" />
          </>
        ),
      },
      {
        id: "clocks",
        title: "Clock circuitry",
        lead: "One 50 MHz oscillator distributed to three FPGA clock inputs, plus SMA clock in and out.",
        Body: () => (
          <>
            <P>
              A 50 MHz oscillator feeds a low-jitter clock buffer that distributes three copies to the FPGA. Two SMA connectors
              accept an external clock or drive one out of the board. Every clock input reaches a PLL clock pin, so any of them
              can be the reference for a PLL.
            </P>
            <Table
              head={["Signal", "FPGA pin", "Description", "I/O standard"]}
              mono={[0, 1]}
              rows={[
                ["CLOCK_50", "PIN_Y2", "50 MHz clock input", "3.3 V"],
                ["CLOCK2_50", "PIN_AG14", "50 MHz clock input", "3.3 V"],
                ["CLOCK3_50", "PIN_AG15", "50 MHz clock input", "Depends on JP6"],
                ["SMA_CLKOUT", "PIN_AE23", "External clock output (PLL4)", "Depends on JP6"],
                ["SMA_CLKIN", "PIN_AH14", "External clock input", "3.3 V"],
              ]}
            />
            <TryIt component="osc" />
          </>
        ),
      },
    ],
  },
  {
    title: "Multimedia",
    sections: [
      {
        id: "vga",
        title: "VGA output",
        lead: "15-pin D-SUB driven by the FPGA's sync signals and an ADV7123 triple video DAC.",
        Body: () => (
          <>
            <P>
              <Code>VGA_HS</Code> and <Code>VGA_VS</Code> come straight from the FPGA, while the ADV7123 converts{" "}
              <Code>VGA_R/G/B[7:0]</Code> into analog colour (only the upper 8 of its 10 bits are used). The DAC supports up to
              SXGA (1280 x 1024) with a 100 MHz bandwidth.
            </P>
            <P>
              Each line starts with an active-low sync pulse (a), followed by the back porch (b), the display interval (c) and the
              front porch (d). RGB must be 0 V outside the display interval. Vertical timing works the same way in lines.
            </P>
            <H2>Horizontal timing</H2>
            <Table
              head={["Mode", "Resolution", "a (µs)", "b (µs)", "c (µs)", "d (µs)", "Pixel clock (MHz)"]}
              rows={[
                ["VGA 60 Hz", "640x480", "3.8", "1.9", "25.4", "0.6", "25"],
                ["VGA 85 Hz", "640x480", "1.6", "2.2", "17.8", "1.6", "36"],
                ["SVGA 60 Hz", "800x600", "3.2", "2.2", "20", "1", "40"],
                ["SVGA 75 Hz", "800x600", "1.6", "3.2", "16.2", "0.3", "49"],
                ["SVGA 85 Hz", "800x600", "1.1", "2.7", "14.2", "0.6", "56"],
                ["XGA 60 Hz", "1024x768", "2.1", "2.5", "15.8", "0.4", "65"],
                ["XGA 70 Hz", "1024x768", "1.8", "1.9", "13.7", "0.3", "75"],
                ["XGA 85 Hz", "1024x768", "1.0", "2.2", "10.8", "0.5", "95"],
                ["SXGA 60 Hz", "1280x1024", "1.0", "2.3", "11.9", "0.4", "108"],
              ]}
            />
            <H2>Vertical timing</H2>
            <Table
              head={["Mode", "Resolution", "a (lines)", "b (lines)", "c (lines)", "d (lines)", "Pixel clock (MHz)"]}
              rows={[
                ["VGA 60 Hz", "640x480", "2", "33", "480", "10", "25"],
                ["VGA 85 Hz", "640x480", "3", "25", "480", "1", "36"],
                ["SVGA 60 Hz", "800x600", "4", "23", "600", "1", "40"],
                ["SVGA 75 Hz", "800x600", "3", "21", "600", "1", "49"],
                ["SVGA 85 Hz", "800x600", "3", "27", "600", "1", "56"],
                ["XGA 60 Hz", "1024x768", "6", "29", "768", "3", "65"],
                ["XGA 70 Hz", "1024x768", "6", "29", "768", "3", "75"],
                ["XGA 85 Hz", "1024x768", "3", "36", "768", "1", "95"],
                ["SXGA 60 Hz", "1280x1024", "3", "38", "1024", "1", "108"],
              ]}
            />
            <Callout>The DE2-115 RGB bus is 8 bits per channel, not 10 as on the DE2 and DE2-70.</Callout>
            <TryIt component="vga">The monitor under the board shows the VGA port's output.</TryIt>
            <Pins group="VGA" />
          </>
        ),
      },
      {
        id: "audio",
        title: "24-bit audio CODEC",
        lead: "Wolfson WM8731 with mic-in, line-in and line-out, sample rates from 8 to 96 kHz.",
        Body: () => (
          <>
            <P>
              The WM8731 is configured over the serial I2C bus (<Code>I2C_SCLK</Code>, <Code>I2C_SDAT</Code>) and streams audio
              over <Code>AUD_ADCDAT</Code> / <Code>AUD_DACDAT</Code> with bit clock <Code>AUD_BCLK</Code> and left/right clocks{" "}
              <Code>AUD_ADCLRCK</Code> / <Code>AUD_DACLRCK</Code>. <Code>AUD_XCK</Code> supplies the chip clock (for example
              18.432 MHz from a PLL).
            </P>
            <Callout kind="warn" title="Shared I2C bus">
              The audio CODEC, the TV decoder and the HSMC connector share one I2C bus. With the HSMC loopback adapter fitted,
              I2C_SCL is routed back to I2C_SDA and neither the audio nor the video chip will work.
            </Callout>
            <Pins group="Audio CODEC / I2C" />
          </>
        ),
      },
      {
        id: "tv-decoder",
        title: "TV decoder",
        lead: "ADV7180 converts NTSC, PAL and SECAM into ITU-R BT.656 YCrCb 4:2:2.",
        Body: () => (
          <>
            <P>
              The ADV7180 detects the analog standard automatically and outputs 8-bit ITU-R BT.656 data on{" "}
              <Code>TD_DATA[7:0]</Code> with <Code>TD_HS</Code>, <Code>TD_VS</Code> and a 27 MHz clock <Code>TD_CLK27</Code>. Its
              registers are programmed over I2C at address 0x40 (write) / 0x41 (read).
            </P>
            <H2>Implementing a TV encoder</H2>
            <P>
              The board has no TV encoder chip, but the ADV7123 video DAC can be used as one: the FPGA computes the composite (or
              S-Video Y/C) signal from Y, U and V with sine/cosine tables and drives it through the DAC.
            </P>
            <Pins group="TV Decoder" />
          </>
        ),
      },
      {
        id: "ir",
        title: "IR receiver",
        lead: "38 kHz infrared receiver and the NEC-protocol remote that ships with the kit.",
        Body: () => (
          <>
            <P>
              The IRM-V538N7 receiver demodulates the 38 kHz carrier (up to about 4 kbps) and passes the signal to the FPGA on{" "}
              <Code>IRDA_RXD</Code>. The remote's uPD6121G encoder sends a frame made of a lead code, a 16-bit custom code, an
              8-bit key code, the inverted key code and an end bit.
            </P>
            <H2>Key codes (manual Table 6-3)</H2>
            <Table
              head={["Key", "Code", "Key", "Code", "Key", "Code", "Key", "Code"]}
              mono={[1, 3, 5, 7]}
              rows={[
                ["A", "0x0F", "B", "0x13", "C", "0x10", "Power", "0x12"],
                ["1", "0x01", "2", "0x02", "3", "0x03", "Channel ▲", "0x1A"],
                ["4", "0x04", "5", "0x05", "6", "0x06", "Channel ▼", "0x1E"],
                ["7", "0x07", "8", "0x08", "9", "0x09", "Volume ▲", "0x1B"],
                ["Menu", "0x11", "0", "0x00", "Return", "0x17", "Volume ▼", "0x1F"],
                ["Play", "0x16", "◀", "0x14", "▶", "0x18", "Mute", "0x0C"],
              ]}
            />
            <TryIt component="ir">Press buttons on the simulated remote and watch U21 and the event log.</TryIt>
            <Pins group="IR Receiver" />
          </>
        ),
      },
    ],
  },
  {
    title: "Connectivity",
    sections: [
      {
        id: "rs232",
        title: "RS-232 serial port",
        lead: "ZT3232 transceiver and a DB9 connector with RTS/CTS flow control.",
        Body: () => (
          <>
            <P>
              The Control Panel's default settings are a useful starting point: 115200 baud, no parity, 8 data bits, 1 stop bit,
              with RTS/CTS flow control.
            </P>
            <Pins group="RS-232" />
          </>
        ),
      },
      {
        id: "ps2",
        title: "PS/2 port",
        lead: "One mini-DIN connector; a Y-cable lets a keyboard and mouse share it.",
        Body: () => (
          <>
            <P>
              A PS/2 device clocks data on <Code>PS2_CLK</Code> / <Code>PS2_DAT</Code>; the controller samples data on the
              falling clock edge. Each byte is an 11-bit frame: start bit (0), 8 data bits LSB first, odd parity and a stop bit (1).
              With only one device connected, use <Code>PS2_CLK</Code> and <Code>PS2_DAT</Code>; the second pair is for a
              Y-cable.
            </P>
            <P>
              To send to the device, the host holds the clock low for at least one clock period (inhibit), pulls data low and
              releases the clock (request). The device then clocks in 8 data bits, parity and stop, and acknowledges by pulling
              data low.
            </P>
            <Pins group="PS/2" />
          </>
        ),
      },
      {
        id: "ethernet",
        title: "Gigabit Ethernet",
        lead: "Two Marvell 88E1111 PHYs, RGMII by default and MII selectable per port.",
        Body: () => (
          <>
            <P>
              Each PHY supports 10/100/1000 Mbps on Cat 5e cable. Only RGMII and MII are wired on the board; JP1 (ENET0) and JP2
              (ENET1) select the mode, and the board needs a hardware reset after changing them.
            </P>
            <Table
              head={["Setting", "Default"]}
              rows={[
                ["PHY address (MDIO)", "10000 for ENET0, 10001 for ENET1"],
                ["Auto-negotiation", "Advertise all capabilities, prefer master"],
                ["Hardware configuration", "RGMII to copper (1011) / GMII to copper (1111)"],
                ["125 MHz clock output", "Disabled"],
                ["Management interface", "MDC/MDIO"],
                ["Interrupt", "INTn active low"],
              ]}
            />
            <Table
              head={["JP1 / JP2", "PHY mode"]}
              rows={[
                ["Short pins 1–2", "RGMII (factory default)"],
                ["Short pins 2–3", "MII"],
              ]}
            />
            <Pins group="Ethernet" />
          </>
        ),
      },
      {
        id: "usb",
        title: "USB host and device",
        lead: "Type-A host and type-B device connectors on a single USB controller chip.",
        Body: () => (
          <>
            <P>
              The ISP1362 provides USB 2.0 host and device controllers at full speed (12 Mbit/s) and low speed (1.5 Mbit/s). The
              FPGA talks to it over a 16-bit bus (<Code>OTG_DATA</Code>, <Code>OTG_ADDR</Code>) with chip select, read/write
              strobes, interrupts and DMA handshakes. Most of the work in a USB application is the software driver, typically
              running on a Nios II processor.
            </P>
            <Callout title="Board revisions">
              The v1.02 user manual describes the Philips ISP1362. Later DE2-115 revisions — including the board in the SILIQON photo
              and the datasheet on System CD v3.0.6 — use a Cypress CY7C67200 EZ-OTG controller instead. Check the chip on your board
              and use the matching pin assignments from its System CD.
            </Callout>
            <Pins group="USB (ISP1362)" />
          </>
        ),
      },
    ],
  },
  {
    title: "Expansion",
    sections: [
      {
        id: "gpio",
        title: "GPIO headers",
        lead: "40-pin expansion header JP5 (voltage set by JP6) and 14-pin header JP4.",
        Body: () => (
          <>
            <H2>40-pin expansion header (JP5)</H2>
            <P>
              JP5 connects 36 FPGA pins plus 5 V, 3.3 V and two GND pins. Every data pin has two diodes and a resistor for
              protection against high and low voltages. The pins are in FPGA bank 4, whose VCCIO is chosen with JP6.
            </P>
            <Table
              head={["JP6", "VCCIO4 / JP5 I/O voltage"]}
              rows={[
                ["Short pins 1–2", "1.5 V"],
                ["Short pins 3–4", "1.8 V"],
                ["Short pins 5–6", "2.5 V"],
                ["Short pins 7–8", "3.3 V (default)"],
              ]}
            />
            <Table
              head={["Supply on JP5", "Max. current"]}
              rows={[
                ["5 V", "1 A"],
                ["3.3 V", "1.5 A"],
              ]}
            />
            <Callout kind="warn">
              Match the I/O standard to your daughter card: with JP6 at 1.8 V, a 3.3 V card may not work. Column I/Os on this
              header only support emulated LVDS transmitters (<Code>LVDS_E_3R</Code>) with external resistors.
            </Callout>
            <Pins group="GPIO Expansion (JP5)" />
            <H2>14-pin general purpose header (JP4)</H2>
            <P>Seven 3.3 V FPGA I/Os, plus 3.3 V and six GND pins.</P>
            <Pins group="14-pin GPIO (JP4)" />
          </>
        ),
      },
      {
        id: "hsmc",
        title: "HSMC connector",
        lead: "High Speed Mezzanine Card connector with 82 FPGA pins, LVDS pairs, clocks and JTAG.",
        Body: () => (
          <>
            <P>
              HSMC daughter cards extend the board with high-speed LVDS and single-ended signals, clock inputs and outputs, and
              JTAG. <Code>HSMC_SDA</Code> / <Code>HSMC_SCLK</Code> share the I2C bus with the audio CODEC and TV decoder. The I/O
              pins are in banks 5 and 6, whose VCCIO is set with JP7.
            </P>
            <Table
              head={["JP7", "VCCIO5 & VCCIO6 / HSMC I/O voltage"]}
              rows={[
                ["Short pins 1–2", "1.5 V"],
                ["Short pins 3–4", "1.8 V"],
                ["Short pins 5–6", "2.5 V (default)"],
                ["Short pins 7–8", "3.3 V"],
              ]}
            />
            <Table
              head={["Supply on HSMC", "Max. current"]}
              rows={[
                ["12 V", "1 A"],
                ["3.3 V", "1.5 A"],
              ]}
            />
            <Callout>LVDS receivers need a 100 Ω termination resistor between each P/N input pair.</Callout>
            <Pins group="HSMC" />
          </>
        ),
      },
    ],
  },
  {
    title: "Memory",
    sections: [
      {
        id: "memory",
        title: "SRAM, SDRAM, Flash, EEPROM, SD",
        lead: "On-board memories and storage, all wired directly to the FPGA.",
        Body: () => (
          <>
            <H2>SRAM</H2>
            <P>2 MB with a 16-bit data bus, up to about 125 MHz at 3.3 V — suited to high-throughput media processing.</P>
            <Pins group="SRAM" />
            <H2>SDRAM</H2>
            <P>
              128 MB from two 64 MB devices. Each has its own 16-bit data lines and byte masks; address and control lines are
              shared, giving a 32-bit bus. 3.3 V LVCMOS.
            </P>
            <Pins group="SDRAM" />
            <H2>Flash</H2>
            <P>8 MB of NOR flash on an 8-bit data bus (BYTE# tied low), 3.3 V CMOS. Typically used for software binaries, images and sounds.</P>
            <Pins group="Flash" />
            <H2>EEPROM</H2>
            <P>32 Kb on I2C, for data such as version information or MAC addresses. Address 0xA0 to write, 0xA1 to read.</P>
            <Pins group="EEPROM" />
            <H2>SD card</H2>
            <P>The socket on the underside supports SPI mode and SD 1-bit / 4-bit modes through a custom controller.</P>
            <Pins group="SD Card" />
          </>
        ),
      },
    ],
  },
  {
    title: "Reference",
    sections: [
      {
        id: "pins",
        title: "Pin explorer",
        lead: "All 525 signal-to-pin assignments from the DE2-115 System CD, searchable.",
        Body: PinExplorer,
      },
      {
        id: "demonstrations",
        title: "Reference demonstrations",
        lead: "The Terasic demos on the System CD (DE2_115_demonstrations).",
        Body: () => (
          <Table
            head={["Demo", "Project directory", "What it shows"]}
            mono={[1]}
            rows={[
              ["Factory configuration", "DE2_115_Default", "LEDs, 7-segment, LCD, VGA image, 1 kHz tone"],
              ["TV box", "DE2_115_TV", "ADV7180 → SDRAM de-interlacing → VGA"],
              ["USB paintbrush", "DE2_115_NIOS_HOST_MOUSE_VGA", "Nios II USB host mouse drawing on VGA"],
              ["USB device", "DE2_115_NIOS_DEVICE_LED", "Board as a USB device controlling a counter"],
              ["Karaoke machine", "DE2_115_i2sound", "Mic + line-in mixed to line-out over I2C config"],
              ["SD card", "DE2_115_SD_CARD", "FAT16/32 file listing in 4-bit SD mode"],
              ["SD card music player", "DE2_115_SD_Card_Audio_Player", "WAV playback with IR remote control"],
              ["PS/2 mouse", "DE2_115_PS2_DEMO", "Mouse displacement on 7-segment, buttons on LEDG"],
              ["IR receiver", "DE2_115_IR", "NEC frames decoded onto the 7-segment displays"],
              ["Music synthesizer", "DE2_115_Synthesizer", "PS/2 keyboard as a piano with VGA staff"],
              ["Audio recorder", "DE2_115_AUDIO", "Record and play back at 8–96 kHz"],
              ["Web server", "DE2_115_Web_Server", "NicheStack TCP/IP on MicroC/OS-II over Ethernet"],
            ]}
          />
        ),
      },
    ],
  },
];

export const ALL_SECTIONS = DOC_GROUPS.flatMap((g) => g.sections);

function SegmentLegend() {
  return (
    <div className="my-5 flex items-center gap-6">
      <svg viewBox="0 0 70 100" className="h-32 w-auto">
        <rect width="70" height="100" fill="#16191d" />
        <g fill="#ff3b2a">
          <polygon points="18,10 22,6 48,6 52,10 48,14 22,14" />
          <polygon points="54,12 58,16 58,44 54,48 50,44 50,16" />
          <polygon points="54,52 58,56 58,84 54,88 50,84 50,56" />
          <polygon points="18,90 22,86 48,86 52,90 48,94 22,94" />
          <polygon points="16,52 20,56 20,84 16,88 12,84 12,56" />
          <polygon points="16,12 20,16 20,44 16,48 12,44 12,16" />
          <polygon points="18,50 22,46 48,46 52,50 48,54 22,54" />
        </g>
        <g fill="#ffffff" className="font-mono" fontSize="8" textAnchor="middle">
          <text x="35" y="12.5">0</text>
          <text x="54" y="33">1</text>
          <text x="54" y="73">2</text>
          <text x="35" y="92.5">3</text>
          <text x="16" y="73">4</text>
          <text x="16" y="33">5</text>
          <text x="35" y="52.5">6</text>
        </g>
      </svg>
      <p className="text-[15px] text-ink-600">
        Segment <Code>HEXn[0]</Code> is the top bar (a), going clockwise to <Code>HEXn[5]</Code> (f), with <Code>HEXn[6]</Code> the
        middle bar (g).
      </p>
    </div>
  );
}

function FpgaSummary() {
  const info = useApi<{ resources: { name: string; value: string }[]; configurationSchemes: string[] }>("/api/fpga");
  return (
    <>
      <P>
        Every peripheral on the DE2-115 is wired directly to the Cyclone IV E <Code>EP4CE115F29C7</Code>: a 1.2 V, SRAM-based FPGA
        made on TSMC's 60 nm low-k process and packaged in a 780-ball FineLine BGA. Its configuration is lost at power-off and
        reloaded from the EPCS64 every time the board starts.
      </P>
      <Table head={["Resource", "EP4CE115"]} rows={(info.data?.resources ?? []).map((r) => [r.name, r.value])} />
      <P>
        Supported configuration schemes: {(info.data?.configurationSchemes ?? []).join(", ")}. The DE2-115 wires up Active Serial
        (from the EPCS64) and JTAG (through the on-board USB-Blaster).
      </P>
      <Link to="/fpga" className="link-arrow my-6">
        Architecture, ball map and I/O banks →
      </Link>
      <TryIt component="fpga">Select the FPGA on the board to see its live configuration state.</TryIt>
    </>
  );
}

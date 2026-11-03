import { useApi, type DesignDetail } from "../../lib/api";
import { siliqonTest } from "../../sim/designs/siliqonTest";
import { CodeBlock } from "../ui/CodeBlock";
import { Callout, Code, H2, P, Table, TryIt, UL } from "./blocks";

export function TestDesignDoc() {
  const api = useApi<DesignDetail>("/api/designs/siliqon_test");
  const source = api.data?.sources[0]?.content ?? siliqonTest.fallbackSource[0].content;

  return (
    <>
      <P>
        <Code>designs/siliqon_test/siliqon_test.v</Code> is a small bring-up design that exercises every peripheral the
        simulator renders. It is stored in the simulated EPCS64, so it runs as soon as the board is powered.
      </P>

      <H2>Controls and outputs</H2>
      <Table
        head={["Input", "Function", "Output", "Shows"]}
        mono={[0, 2]}
        rows={[
          ["SW[7:0]", "Operand A", "HEX7·HEX6", "A in hex"],
          ["SW[15:8]", "Operand B", "HEX5·HEX4", "B in hex"],
          ["SW[17:16]", "00 ADD · 01 SUB · 10 MUL · 11 XOR", "HEX3–HEX0", "16-bit result"],
          ["KEY[0]", "Reset (active low)", "LEDR[17:0]", "Mirror of SW[17:0]"],
          ["KEY[1]", "Hold to pause the scanner", "LEDG[7:0]", "Bouncing light, 10 Hz"],
          ["KEY[2]", "Hold for a 4x faster scanner", "LEDG[8]", "1 Hz heartbeat"],
          ["KEY[3]", "Hold for lamp test", "LCD", "“SILIQON DE2-115” / “AA+BB=RRRR ADD”"],
          ["", "", "VGA", "Colour bars + the result as 16 bit cells"],
        ]}
      />

      <H2>Modules</H2>
      <UL
        items={[
          <><b>siliqon_test</b> — top level: ALU, 10 Hz tick and 1 Hz heartbeat dividers, scanner, LED/HEX outputs and the LCD character map.</>,
          <><b>hex7seg</b> — hex digit to active-low segment pattern.</>,
          <>
            <b>lcd_driver</b> — waits about 21 ms after reset, sends <Code>0x38 0x0C 0x01 0x06</Code>, then rewrites both lines
            forever. Each byte gets a 2<sup>17</sup>-cycle slot (~2.6 ms) with EN high for 640 ns.
          </>,
          <><b>vga_test_pattern</b> — 640x480 @ 60 Hz using a 25 MHz pixel enable derived from CLOCK_50.</>,
        ]}
      />

      <H2>How the simulator runs it</H2>
      <P>
        The simulator does not interpret Verilog yet. <Code>client/src/sim/designs/siliqonTest.ts</Code> is a cycle-level
        TypeScript model of this file: the scanner tick, heartbeat toggle and every LCD byte happen on the same{" "}
        <Code>CLOCK_50</Code> cycle as in the Verilog, and the VGA picture uses the same pixel equations. Keep both files in
        sync when you change the design.
      </P>
      <Callout title="Next stage">
        Replacing the model with a Verilog engine only needs a new implementation of the <Code>DesignInstance</Code> interface
        that maps the top-level ports onto the board's pins. The board UI, LCD controller and VGA monitor stay the same.
      </Callout>

      <TryIt component="sw">Set SW[7:0] and SW[15:8], then change SW[17:16] to switch the operation.</TryIt>

      <H2>Source</H2>
      <CodeBlock code={source} title="designs/siliqon_test/siliqon_test.v" maxHeight="80vh" />
    </>
  );
}

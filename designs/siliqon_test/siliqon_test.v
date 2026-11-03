// =============================================================================
//  SILIQON — board bring-up / test design for the Terasic DE2-115
// -----------------------------------------------------------------------------
//  Exercises every user-visible peripheral the SILIQON simulator renders:
//
//    SW[7:0]    operand A            HEX7..HEX6   A (hex)
//    SW[15:8]   operand B            HEX5..HEX4   B (hex)
//    SW[17:16]  ALU op               HEX3..HEX0   16-bit result (hex)
//               00 ADD  01 SUB       LEDR[17:0]   mirrors SW[17:0]
//               10 MUL  11 XOR       LEDG[7:0]    bouncing "scanner"
//                                    LEDG[8]      1 Hz heartbeat
//    KEY[0]     reset (active low)   LCD          title + live equation
//    KEY[1]     hold to pause        VGA          colour bars + result bits
//    KEY[2]     hold for 4x speed
//    KEY[3]     hold for lamp test (all LEDs / segments on)
//
//  Pin assignments: DE2_115_pin_assignments.csv from the DE2-115 System CD.
// =============================================================================
module siliqon_test (
    input  wire        CLOCK_50,
    input  wire [3:0]  KEY,
    input  wire [17:0] SW,

    output wire [17:0] LEDR,
    output wire [8:0]  LEDG,
    output wire [6:0]  HEX0, HEX1, HEX2, HEX3, HEX4, HEX5, HEX6, HEX7,

    output wire [7:0]  LCD_DATA,
    output wire        LCD_EN,
    output wire        LCD_RW,
    output wire        LCD_RS,
    output wire        LCD_ON,
    output wire        LCD_BLON,

    output wire [7:0]  VGA_R,
    output wire [7:0]  VGA_G,
    output wire [7:0]  VGA_B,
    output wire        VGA_CLK,
    output wire        VGA_BLANK_N,
    output wire        VGA_SYNC_N,
    output wire        VGA_HS,
    output wire        VGA_VS
);

    // Push-buttons are debounced on the board and read 0 while pressed.
    wire rst_n     =  KEY[0];
    wire pause     = ~KEY[1];
    wire fast      = ~KEY[2];
    wire lamp_test = ~KEY[3];

    // -------------------------------------------------------------------------
    //  ALU
    // -------------------------------------------------------------------------
    wire [7:0] a  = SW[7:0];
    wire [7:0] b  = SW[15:8];
    wire [1:0] op = SW[17:16];

    reg [15:0] result;
    always @(*) begin
        case (op)
            2'd0:    result = {8'd0, a} + {8'd0, b};
            2'd1:    result = {8'd0, a} - {8'd0, b};   // wraps to 16-bit two's complement
            2'd2:    result = a * b;                   // evaluated at 16-bit width
            default: result = {8'd0, a ^ b};
        endcase
    end

    // -------------------------------------------------------------------------
    //  Time base: 10 Hz scanner tick (40 Hz with KEY2) and 1 Hz heartbeat
    // -------------------------------------------------------------------------
    localparam [22:0] TICK_DIV = 23'd5_000_000;
    localparam [24:0] BEAT_DIV = 25'd25_000_000;

    reg [22:0] tick_cnt;
    reg        tick;
    always @(posedge CLOCK_50 or negedge rst_n) begin
        if (!rst_n) begin
            tick_cnt <= 23'd0;
            tick     <= 1'b0;
        end else begin
            tick <= 1'b0;
            if (tick_cnt >= (fast ? TICK_DIV / 4 : TICK_DIV) - 1'b1) begin
                tick_cnt <= 23'd0;
                tick     <= 1'b1;
            end else begin
                tick_cnt <= tick_cnt + 1'b1;
            end
        end
    end

    reg [24:0] beat_cnt;
    reg        beat;
    always @(posedge CLOCK_50 or negedge rst_n) begin
        if (!rst_n) begin
            beat_cnt <= 25'd0;
            beat     <= 1'b0;
        end else if (beat_cnt == BEAT_DIV - 1'b1) begin
            beat_cnt <= 25'd0;
            beat     <= ~beat;
        end else begin
            beat_cnt <= beat_cnt + 1'b1;
        end
    end

    // One-hot light that bounces between LEDG[0] and LEDG[7].
    reg [7:0] scan;
    reg       scan_dir;   // 0 = towards LEDG[7], 1 = towards LEDG[0]
    always @(posedge CLOCK_50 or negedge rst_n) begin
        if (!rst_n) begin
            scan     <= 8'b0000_0001;
            scan_dir <= 1'b0;
        end else if (tick && !pause) begin
            if (!scan_dir) begin
                if (scan[6]) scan_dir <= 1'b1;
                scan <= scan << 1;
            end else begin
                if (scan[1]) scan_dir <= 1'b0;
                scan <= scan >> 1;
            end
        end
    end

    // -------------------------------------------------------------------------
    //  LEDs and 7-segment displays
    // -------------------------------------------------------------------------
    assign LEDR = lamp_test ? {18{1'b1}} : SW;
    assign LEDG = lamp_test ? {9{1'b1}}  : {beat, scan};

    wire [6:0] seg [0:7];
    hex7seg u_h0 (.digit(result[3:0]),   .seg(seg[0]));
    hex7seg u_h1 (.digit(result[7:4]),   .seg(seg[1]));
    hex7seg u_h2 (.digit(result[11:8]),  .seg(seg[2]));
    hex7seg u_h3 (.digit(result[15:12]), .seg(seg[3]));
    hex7seg u_h4 (.digit(b[3:0]),        .seg(seg[4]));
    hex7seg u_h5 (.digit(b[7:4]),        .seg(seg[5]));
    hex7seg u_h6 (.digit(a[3:0]),        .seg(seg[6]));
    hex7seg u_h7 (.digit(a[7:4]),        .seg(seg[7]));

    // Segments are active low: 7'b0000000 lights all of them.
    assign HEX0 = lamp_test ? 7'b0000000 : seg[0];
    assign HEX1 = lamp_test ? 7'b0000000 : seg[1];
    assign HEX2 = lamp_test ? 7'b0000000 : seg[2];
    assign HEX3 = lamp_test ? 7'b0000000 : seg[3];
    assign HEX4 = lamp_test ? 7'b0000000 : seg[4];
    assign HEX5 = lamp_test ? 7'b0000000 : seg[5];
    assign HEX6 = lamp_test ? 7'b0000000 : seg[6];
    assign HEX7 = lamp_test ? 7'b0000000 : seg[7];

    // -------------------------------------------------------------------------
    //  16x2 LCD: "SILIQON DE2-115 " / "AA+BB=RRRR ADD  "
    // -------------------------------------------------------------------------
    localparam [127:0] LINE1 = "SILIQON DE2-115 ";

    function [7:0] hex_ascii(input [3:0] n);
        hex_ascii = (n < 4'd10) ? 8'h30 + n : 8'h37 + n;
    endfunction

    wire [4:0] char_idx;
    reg  [7:0] char_code;
    always @(*) begin
        if (!char_idx[4]) begin
            char_code = LINE1[(15 - char_idx[3:0]) * 8 +: 8];
        end else begin
            case (char_idx[3:0])
                4'd0:  char_code = hex_ascii(a[7:4]);
                4'd1:  char_code = hex_ascii(a[3:0]);
                4'd2:  char_code = (op == 2'd0) ? "+" : (op == 2'd1) ? "-" : (op == 2'd2) ? "*" : "^";
                4'd3:  char_code = hex_ascii(b[7:4]);
                4'd4:  char_code = hex_ascii(b[3:0]);
                4'd5:  char_code = "=";
                4'd6:  char_code = hex_ascii(result[15:12]);
                4'd7:  char_code = hex_ascii(result[11:8]);
                4'd8:  char_code = hex_ascii(result[7:4]);
                4'd9:  char_code = hex_ascii(result[3:0]);
                4'd11: char_code = (op == 2'd0) ? "A" : (op == 2'd1) ? "S" : (op == 2'd2) ? "M" : "X";
                4'd12: char_code = (op == 2'd0) ? "D" : (op == 2'd1) ? "U" : (op == 2'd2) ? "U" : "O";
                4'd13: char_code = (op == 2'd0) ? "D" : (op == 2'd1) ? "B" : (op == 2'd2) ? "L" : "R";
                default: char_code = " ";
            endcase
        end
    end

    lcd_driver u_lcd (
        .clk      (CLOCK_50),
        .rst_n    (rst_n),
        .char_idx (char_idx),
        .char_code(char_code),
        .lcd_data (LCD_DATA),
        .lcd_rs   (LCD_RS),
        .lcd_en   (LCD_EN)
    );

    assign LCD_RW   = 1'b0;   // write only
    assign LCD_ON   = 1'b1;
    assign LCD_BLON = 1'b0;   // the DE2-115 module has no backlight

    // -------------------------------------------------------------------------
    //  VGA 640x480 @ 60 Hz
    // -------------------------------------------------------------------------
    vga_test_pattern u_vga (
        .clk50  (CLOCK_50),
        .rst_n  (rst_n),
        .bits   (result),
        .r      (VGA_R),
        .g      (VGA_G),
        .b      (VGA_B),
        .vga_clk(VGA_CLK),
        .hs     (VGA_HS),
        .vs     (VGA_VS),
        .blank_n(VGA_BLANK_N)
    );

    assign VGA_SYNC_N = 1'b0;

endmodule


// =============================================================================
//  Hex digit -> active-low 7-segment pattern, seg[6:0] = {g,f,e,d,c,b,a}
// =============================================================================
module hex7seg (
    input  wire [3:0] digit,
    output reg  [6:0] seg
);
    always @(*) begin
        case (digit)
            4'h0: seg = 7'b1000000;
            4'h1: seg = 7'b1111001;
            4'h2: seg = 7'b0100100;
            4'h3: seg = 7'b0110000;
            4'h4: seg = 7'b0011001;
            4'h5: seg = 7'b0010010;
            4'h6: seg = 7'b0000010;
            4'h7: seg = 7'b1111000;
            4'h8: seg = 7'b0000000;
            4'h9: seg = 7'b0010000;
            4'hA: seg = 7'b0001000;
            4'hB: seg = 7'b0000011;
            4'hC: seg = 7'b1000110;
            4'hD: seg = 7'b0100001;
            4'hE: seg = 7'b0000110;
            default: seg = 7'b0001110;   // F
        endcase
    end
endmodule


// =============================================================================
//  HD44780 driver (8-bit bus, write only)
// -----------------------------------------------------------------------------
//  Waits ~21 ms after reset, sends the init sequence, then rewrites both lines
//  forever. Each byte gets a 2^17-cycle slot (~2.6 ms at 50 MHz), which covers
//  the slowest instruction (clear display, 1.52 ms). EN is high for 32 cycles
//  (640 ns) after 16 cycles (320 ns) of address/data setup.
// =============================================================================
module lcd_driver (
    input  wire       clk,
    input  wire       rst_n,
    output reg  [4:0] char_idx,
    input  wire [7:0] char_code,
    output reg  [7:0] lcd_data,
    output reg        lcd_rs,
    output wire       lcd_en
);
    localparam [5:0] LAST_STEP = 6'd37;   // 4 init + (1 addr + 16 chars) x 2 lines

    reg [19:0] wait_cnt;
    reg        ready;
    reg [16:0] slot;
    reg [5:0]  step;

    always @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            wait_cnt <= 20'd0;
            ready    <= 1'b0;
            slot     <= 17'd0;
            step     <= 6'd0;
        end else if (!ready) begin
            wait_cnt <= wait_cnt + 1'b1;
            if (&wait_cnt) ready <= 1'b1;
        end else begin
            slot <= slot + 1'b1;
            if (&slot) step <= (step == LAST_STEP) ? 6'd4 : step + 1'b1;
        end
    end

    always @(*) begin
        lcd_rs   = 1'b0;
        lcd_data = 8'h00;
        char_idx = 5'd0;
        case (step)
            6'd0:  lcd_data = 8'h38;   // function set: 8-bit, 2 lines, 5x8 font
            6'd1:  lcd_data = 8'h0C;   // display on, cursor off, blink off
            6'd2:  lcd_data = 8'h01;   // clear display
            6'd3:  lcd_data = 8'h06;   // entry mode: increment, no shift
            6'd4:  lcd_data = 8'h80;   // DDRAM address 0x00 (line 1)
            6'd21: lcd_data = 8'hC0;   // DDRAM address 0x40 (line 2)
            default: begin
                lcd_rs   = 1'b1;
                char_idx = (step < 6'd21) ? step - 6'd5 : step - 6'd6;
                lcd_data = char_code;
            end
        endcase
    end

    assign lcd_en = ready && (slot >= 17'd16) && (slot < 17'd48);
endmodule


// =============================================================================
//  640x480 @ 60 Hz test pattern (25 MHz pixel clock enable from CLOCK_50)
// -----------------------------------------------------------------------------
//  Rows   0..359 : eight 75% colour bars (white, yellow, cyan, green,
//                  magenta, red, blue, black)
//  Rows 368..471 : sixteen cells showing `bits`, MSB on the left
// =============================================================================
module vga_test_pattern (
    input  wire        clk50,
    input  wire        rst_n,
    input  wire [15:0] bits,
    output reg  [7:0]  r,
    output reg  [7:0]  g,
    output reg  [7:0]  b,
    output wire        vga_clk,
    output reg         hs,
    output reg         vs,
    output reg         blank_n
);
    localparam H_ACTIVE = 640, H_FP = 16, H_SYNC = 96, H_BP = 48, H_TOTAL = 800;
    localparam V_ACTIVE = 480, V_FP = 10, V_SYNC = 2,  V_BP = 33, V_TOTAL = 525;

    reg pix_en;   // high every other CLOCK_50 cycle -> 25 MHz
    always @(posedge clk50 or negedge rst_n)
        if (!rst_n) pix_en <= 1'b0;
        else        pix_en <= ~pix_en;

    assign vga_clk = pix_en;

    reg [9:0] hc, vc;
    always @(posedge clk50 or negedge rst_n) begin
        if (!rst_n) begin
            hc <= 10'd0;
            vc <= 10'd0;
        end else if (pix_en) begin
            if (hc == H_TOTAL - 1) begin
                hc <= 10'd0;
                vc <= (vc == V_TOTAL - 1) ? 10'd0 : vc + 1'b1;
            end else begin
                hc <= hc + 1'b1;
            end
        end
    end

    wire       active = (hc < H_ACTIVE) && (vc < V_ACTIVE);
    wire [2:0] bar    = hc / 80;
    wire [3:0] cell   = hc / 40;
    wire [5:0] cell_x = hc % 40;
    wire       bit_on = bits[4'd15 - cell];

    always @(posedge clk50 or negedge rst_n) begin
        if (!rst_n) begin
            {r, g, b} <= 24'd0;
            hs <= 1'b1;
            vs <= 1'b1;
            blank_n <= 1'b0;
        end else if (pix_en) begin
            hs      <= ~((hc >= H_ACTIVE + H_FP) && (hc < H_ACTIVE + H_FP + H_SYNC));
            vs      <= ~((vc >= V_ACTIVE + V_FP) && (vc < V_ACTIVE + V_FP + V_SYNC));
            blank_n <= active;

            if (!active) begin
                {r, g, b} <= 24'd0;
            end else if (vc < 10'd360) begin
                r <= bar[1] ? 8'h00 : 8'hC0;
                g <= bar[2] ? 8'h00 : 8'hC0;
                b <= bar[0] ? 8'h00 : 8'hC0;
            end else if (vc >= 10'd368 && vc < 10'd472 && cell_x >= 6'd4 && cell_x < 6'd36) begin
                {r, g, b} <= bit_on ? 24'h00E060 : 24'h202028;
            end else begin
                {r, g, b} <= 24'd0;
            end
        end
    end
endmodule

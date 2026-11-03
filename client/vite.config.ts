import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:4000" },
    // The Verilog sources in ../designs are bundled as an offline fallback.
    fs: { allow: [fileURLToPath(new URL("..", import.meta.url))] },
  },
});

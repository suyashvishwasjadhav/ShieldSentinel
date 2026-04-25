import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 9998,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: ["avulsed-jenine-jurally.ngrok-free.dev"],
    proxy: {
      "/api": {
        target: (typeof process !== "undefined" ? process.env.VITE_PROXY_TARGET : null) || "http://127.0.0.1:9997",
        changeOrigin: true,
      },
      "/ws": {
        target: (typeof process !== "undefined" ? process.env.VITE_PROXY_TARGET : "http://127.0.0.1:9997")?.replace("http", "ws") || "ws://127.0.0.1:9997",
        ws: true,
        changeOrigin: true,
      },
    },
  },
});

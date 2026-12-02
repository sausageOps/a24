import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { routeStatusPlugin } from "./vite.routePlugin";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  // `mpa` disables Vite's blanket "rewrite everything to /index.html with 200"
  // SPA fallback. Route resolution is handled explicitly by routeStatusPlugin,
  // which serves valid routes with 200, unknown routes with 404 and never lets
  // a missing .js/.css/.png fall back to HTML.
  appType: "mpa",
  plugins: [react(), tailwindcss(), viteSingleFile(), routeStatusPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    // Bind to all interfaces so the sandbox preview proxy can reach the server.
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    // Deployment hostnames are not known at build time (previews, staging,
    // custom domains); this is a public, read-only front end.
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
    allowedHosts: true,
  },
});

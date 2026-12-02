import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { routeStatusPlugin } from "./vite.routePlugin";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Host allowlist for the dev and preview servers.
 *
 * Vite 7 already accepts `localhost`, `*.localhost` and IP literals
 * (127.0.0.1, [::1], LAN addresses) without configuration — see
 * `isHostAllowedInternal` in vite/dist/node. Everything else must be listed.
 *
 * - `.e2b.app` is the sandbox preview domain (a leading dot allows the domain
 *   and all of its subdomains, e.g. `3000-<sandbox>.e2b.app` and
 *   `4173-<sandbox>.e2b.app`). This replaces the previous unrestricted
 *   `allowedHosts: true`.
 * - Additional deployment hostnames can be added without editing this file:
 *   PREVIEW_ALLOWED_HOSTS="staging.example.com,qa.example.test"
 */
const PREVIEW_HOST_DOMAINS = [".e2b.app"];

function resolveAllowedHosts(): string[] {
  const extraHosts = (process.env.PREVIEW_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  return [...PREVIEW_HOST_DOMAINS, ...extraHosts];
}

const allowedHosts = resolveAllowedHosts();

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
    // Explicit allowlist instead of allowing every Host header.
    allowedHosts,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
    allowedHosts,
  },
});

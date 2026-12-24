import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import SAMPLE from "./src/hotel/default";
import { roomsOf, type Profile } from "./src/hotel/profile";
// private/hotel.ts never goes into the app code, because everybody can read that code. It becomes a file that the worker gives only after login. SAMPLE=1 leaves it out
const file = resolve("private/hotel.ts"), own = existsSync(file) && !process.env.SAMPLE ? ((await import(pathToFileURL(file).href)) as { default: Profile }).default : null;
const files: Record<string, string> = { "hotel/index.json": JSON.stringify([...(own ? [own] : []), SAMPLE].map((h) => ({ id: h.id, name: h.name, rooms: roomsOf(h).length, outlets: h.outlets.length }))), ...(own ? { [`hotel/${own.id}.json`]: JSON.stringify(own) } : {}) };
const hotels: Plugin = {
  name: "hotels",
  generateBundle() { for (const [fileName, source] of Object.entries(files)) this.emitFile({ type: "asset", fileName, source }); },
  configureServer(s) { s.middlewares.use((q, r, next) => { const x = files[(q.url ?? "").slice(1)]; if (!x) return next(); r.setHeader("content-type", "application/json"); r.end(x); }); },
};
// cssTarget: older targets rewrite light-dark() to follow only the system setting, and then the theme button does nothing
export default defineConfig({ plugins: [react(), hotels], build: { chunkSizeWarningLimit: 1500, cssTarget: ["chrome123", "firefox120", "safari17.5"] }, server: { proxy: { "/api": "http://127.0.0.1:8787" } } });

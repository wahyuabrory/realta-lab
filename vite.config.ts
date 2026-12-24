import { existsSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defaultClientConditions, defineConfig } from "vite";
// "#hotel" is the public sample hotel, or private/hotel.ts when that file exists (see package.json, imports). SAMPLE=1 always takes the sample
const mine = existsSync("private/hotel.ts") && !process.env.SAMPLE;
// cssTarget: older targets rewrite light-dark() to follow only the system setting, and then the theme button does nothing
export default defineConfig({ plugins: [react()], resolve: { conditions: [...(mine ? ["own"] : []), ...defaultClientConditions] }, build: { chunkSizeWarningLimit: 1500, cssTarget: ["chrome123", "firefox120", "safari17.5"] }, server: { proxy: { "/api": "http://127.0.0.1:8787" } } });

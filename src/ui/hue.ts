import type { CSSProperties } from "react";
import type { Area } from "../engine/quiz";
const HUE: Partial<Record<Area, number>> = { FO: 250, PUR: 215, HK: 345, IT: 280, FB: 38, BQ: 15, NA: 310, CLUB: 190 };
/** Colors of a department. No department and accounting use yellow: yellow is only a fill, because yellow text on white is dark or cannot be read */
export const hue = (a?: Area) => { const h = a && HUE[a]; return (h === undefined ? { "--h": 92, "--hl": "#18181b", "--hd": "#ffd43b", "--hf": "var(--gold)", "--hc": 0.055 } : { "--h": h, "--hl": `oklch(0.52 0.16 ${h})`, "--hd": `oklch(0.83 0.12 ${h})`, "--hf": `oklch(0.72 0.16 ${h})`, "--hc": 0.025 }) as CSSProperties; };
